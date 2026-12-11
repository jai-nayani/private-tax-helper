// T-MOB-05b (D-120 i, D-128 i): the G-RT measurement on the owner's iPhone. A Debug build launched
// with -g-rt runs the measurement set that tools/g-rt built (`corepack pnpm ios:web:g-rt`) on each
// installed model: the 30 explanations; every synthetic document read as text; and, for a model that
// reads images, each page that has a picture read again with that picture. Every answer and every
// time is saved to Documents/g-rt, for `corepack pnpm g-rt:score` to judge. Nothing here applies a
// guard: the scorer does. Synthetic data only. Debug builds only. Not reviewed or endorsed by the IRS.
// T-MOB-05d (D-130 b): with `-g-rt-adapter` the run is of the reading adapter: only models that have
// one are run, each loaded with it and without its image encoder; the explanations run as always
// (the adapter is not attached for them), every document read as text runs with the adapter attached,
// and there is no read with a picture. The result records the adapter's file, size and SHA-256, which
// the app computes from the file it bundles. Without the flag nothing is different.
#if DEBUG
import CoreGraphics
import CryptoKit
import Foundation
import os
import UIKit

enum GateRun {
    /// The launch options. `-g-rt-limit <n>` runs the first n explanations, the first n documents
    /// read as text, and the first n pictured pages. `-g-rt-model <id>` runs that model only.
    /// `-g-rt-adapter` runs the models that have a reading adapter, with it, on text only.
    struct Options: Equatable, Sendable {
        var limit: Int?
        var modelID: String?
        var readingAdapter = false
    }

    /// The reading adapter a run used: its file, and its size and SHA-256 as the app computed them
    /// from the file it bundles.
    struct AdapterRecord: Codable, Sendable, Equatable {
        let file: String
        let bytes: UInt64
        let sha256: String
    }

    struct WordRecord: Codable, Sendable, Equatable {
        let text: String
        /// x, y, width, height, in the page's unit, with the origin at the bottom left.
        let box: [Double]
        let confidence: Double
    }

    struct ExplainRecord: Codable, Sendable, Equatable {
        let id: String
        /// True for the first request after the model was loaded.
        let afterLoad: Bool
        /// What iOS said the app could still allocate just before the request.
        let availableBefore: UInt64
        /// nominal, fair, serious or critical, as the device reported it just before the request.
        let thermal: String
        let report: GenerateReport?
        let error: String?
    }

    struct ReadRecord: Codable, Sendable, Equatable {
        /// "A": the page's text alone. "B": the page's text with its picture.
        let option: String
        let document: String
        let kind: String
        let page: Int
        /// The form the page is read as (W-2, 1099-INT or 1099-DIV).
        let form: String
        /// How long the document took to read (text recognition), in milliseconds.
        let textMs: Double
        let pageSize: [Double]
        let unit: String
        /// pdf-text, or vision for a page read from a picture.
        let source: String
        let words: [WordRecord]
        /// The size of the picture the model saw, for option B.
        let imagePixels: [Int]?
        let afterLoad: Bool
        let availableBefore: UInt64
        let thermal: String
        let report: GenerateReport?
        let error: String?
    }

    /// One model's run, saved as it goes. `finished` is true once every pass is done.
    struct Result: Codable, Sendable, Equatable {
        var device: String
        var iOS: String
        var modelID: String?
        var promptVersion: String?
        /// The SHA-256 of the set.json the run read, so the scorer can refuse another set.
        var setSha256: String?
        var started: String
        var finished: Bool
        var limit: Int?
        var load: LoadReport?
        /// A code that stopped the whole run (G_RT_...), or a load error's raw value.
        var error: String?
        var explain: [ExplainRecord]
        var read: [ReadRecord]
        /// The reading adapter the run used (`-g-rt-adapter`); nil, and then not in the saved file at
        /// all, for any other run.
        var readingAdapter: AdapterRecord?
    }

    /// The measurement set, as tools/g-rt/build.mjs writes it. Only what the run needs is read.
    struct GateSet: Decodable, Sendable {
        struct Item: Decodable, Sendable {
            let id: String
            let user: String
        }

        struct Explain: Decodable, Sendable {
            let system: String
            let maxTokens: Int
            let items: [Item]
        }

        struct Form: Decodable, Sendable {
            let userTemplate: String
        }

        struct Page: Decodable, Sendable {
            let page: Int
            let form: String
        }

        struct Document: Decodable, Sendable {
            let id: String
            let kind: String
            /// Relative to the set's folder.
            let file: String
            let sha256: String
            let pages: [Page]
        }

        struct Read: Decodable, Sendable {
            let system: String
            let maxTokens: Int
            let imageMaxSide: Int
            let textLayout: String
            let forms: [String: Form]
            let documents: [Document]
        }

        let schemaVersion: Int
        let promptVersion: String
        let seed: Int
        let explain: Explain
        let read: Read
    }

    /// One document read from its file: the document, or why not, and the time the reading took.
    private struct DocumentRead: Sendable {
        let document: ReadDocument?
        let ms: Double
        let error: String?
    }

    private static let log = Logger(subsystem: "PrivateTaxHelper", category: "GateRun")
    /// The folder of the results in the app's Documents folder.
    static let folderName = "g-rt"

    // MARK: Options and pages

    /// The options of a launch, or nil when one of them is given without a valid value.
    static func parse(_ arguments: [String]) -> Options? {
        var limit: Int?
        var modelID: String?
        var readingAdapter = false
        var index = 0
        while index < arguments.count {
            switch arguments[index] {
            case "-g-rt-limit":
                guard index + 1 < arguments.count, let value = Int(arguments[index + 1]), value >= 1 else { return nil }
                limit = value
                index += 2
            case "-g-rt-model":
                guard index + 1 < arguments.count else { return nil }
                modelID = arguments[index + 1]
                index += 2
            case "-g-rt-adapter":
                readingAdapter = true
                index += 1
            default:
                index += 1
            }
        }
        return Options(limit: limit, modelID: modelID, readingAdapter: readingAdapter)
    }

    /// The page's text as the model is given it: words on one line joined by a space, lines joined by
    /// a newline. "lines-gaps" also writes " | " where two words on one line are far apart.
    /// "lines-gaps-level" first turns the words so that the page's lines are level, then puts them in
    /// reading order again: a line that is tilted in a photo stays one line (D-129). Any other layout
    /// is nil. For "lines" and "lines-gaps" the words must already be in reading order.
    static func pageText(_ words: [Word], layout: String) -> String? {
        switch layout {
        case "lines": return joined(words, gaps: false)
        case "lines-gaps": return joined(words, gaps: true)
        case "lines-gaps-level": return joined(ReadingOrder.sorted(levelled(words)), gaps: true)
        default: return nil
        }
    }

    private static func joined(_ words: [Word], gaps: Bool) -> String {
        var text = ""
        for (index, word) in words.enumerated() {
            if index > 0 {
                let previous = words[index - 1]
                if ReadingOrder.sameLine(previous, word) {
                    let gap = word.box.minX - previous.box.maxX
                    let wide = gaps && gap > 1.5 * max(previous.box.height, word.box.height)
                    text += wide ? " | " : " "
                } else {
                    text += "\n"
                }
            }
            text += word.text
        }
        return text
    }

    /// The words turned about the page's origin by the tilt of its lines, so that the lines are level.
    /// The tilt is the median slope from each word to its nearest neighbour on its right (at most two
    /// heights away, and less than a height above or below); with fewer than 8 such pairs the words
    /// are returned as they are. A word keeps its width; its height loses what the tilt added to its
    /// box (the box of a tilted word is taller than the word by about its width times the tilt).
    static func levelled(_ words: [Word]) -> [Word] {
        var slopes: [Double] = []
        for word in words {
            var nearest: (gap: Double, slope: Double)?
            for other in words where other.box.minX > word.box.midX {
                let height = Double(max(word.box.height, other.box.height))
                let gap = Double(other.box.minX - word.box.maxX)
                let rise = Double(other.box.midY - word.box.midY)
                let run = Double(other.box.midX - word.box.midX)
                guard gap >= -height / 2, gap < 2 * height, abs(rise) < height, run > 0 else { continue }
                if let current = nearest, current.gap <= gap { continue }
                nearest = (gap, rise / run)
            }
            if let nearest { slopes.append(nearest.slope) }
        }
        guard slopes.count >= 8 else { return words }
        let tilt = atan(slopes.sorted()[slopes.count / 2])
        let (sine, cosine) = (sin(tilt), cos(tilt))
        return words.map { word in
            let x = Double(word.box.midX)
            let y = Double(word.box.midY)
            let width = Double(word.box.width)
            let height = max(Double(word.box.height) - width * abs(sine), Double(word.box.height) * 0.3)
            let centre = CGPoint(x: x * cosine + y * sine, y: -x * sine + y * cosine)
            return Word(
                text: word.text,
                box: CGRect(x: centre.x - width / 2, y: centre.y - height / 2, width: width, height: height),
                confidence: word.confidence
            )
        }
    }

    /// The picture scaled so its longest side is `maxSide` pixels, keeping its shape. Never enlarged:
    /// a picture that is small enough is returned as it is.
    static func downscaled(_ image: CGImage, maxSide: Int) -> CGImage? {
        let longest = max(image.width, image.height)
        guard longest > maxSide else { return image }
        let scale = Double(maxSide) / Double(longest)
        let width = max(1, Int((Double(image.width) * scale).rounded()))
        let height = max(1, Int((Double(image.height) * scale).rounded()))
        guard let space = CGColorSpace(name: CGColorSpace.sRGB),
              let context = CGContext(
                  data: nil, width: width, height: height, bitsPerComponent: 8, bytesPerRow: 0,
                  space: space, bitmapInfo: CGImageAlphaInfo.noneSkipLast.rawValue
              )
        else { return nil }
        context.interpolationQuality = .high
        context.draw(image, in: CGRect(x: 0, y: 0, width: width, height: height))
        return context.makeImage()
    }

    // MARK: The run

    /// Runs the measurement on each installed model (only `options.modelID` when it is given), saves
    /// each model's result in `folder` as the run goes, and returns the results. A set that cannot be
    /// read, or no model to run, gives one result with the error and nothing else.
    static func run(setFolder: URL, catalog: ModelCatalog, modelsFolder: URL, options: Options, saveTo folder: URL) async -> [Result] {
        guard let setData = try? Data(contentsOf: setFolder.appending(path: "set.json")),
              let set = try? JSONDecoder().decode(GateSet.self, from: setData)
        else {
            let failure = await failed("G_RT_NO_SET", limit: options.limit)
            persist(failure, to: folder, name: "failed-\(Int(Date().timeIntervalSince1970))")
            return [failure]
        }
        let setSha256 = sha256Hex(setData)
        var models = catalog.installed(in: modelsFolder).filter { options.modelID == nil || $0.entry.id == options.modelID }
        guard !models.isEmpty else {
            let failure = await failed("G_RT_NO_MODEL", setSha256: setSha256, limit: options.limit)
            persist(failure, to: folder, name: "failed-\(Int(Date().timeIntervalSince1970))")
            return [failure]
        }
        // A run of the reading adapter is of the models that have one, installed with its file.
        if options.readingAdapter {
            models = models.filter { $0.readingAdapter != nil }
            guard !models.isEmpty else {
                let failure = await failed("G_RT_NO_ADAPTER", setSha256: setSha256, limit: options.limit)
                persist(failure, to: folder, name: "failed-\(Int(Date().timeIntervalSince1970))")
                return [failure]
            }
        }
        var results: [Result] = []
        for installed in models {
            results.append(await runModel(installed, set: set, setFolder: setFolder, setSha256: setSha256, options: options, folder: folder))
        }
        return results
    }

    /// One model: load it, the explanations, the documents as text, then the pictures if it reads images.
    private static func runModel(_ installed: InstalledModel, set: GateSet, setFolder: URL, setSha256: String, options: Options, folder: URL) async -> Result {
        let stamp = Int(Date().timeIntervalSince1970)
        let name = options.readingAdapter ? "\(installed.entry.id)-reading-adapter-\(stamp)" : "\(installed.entry.id)-\(stamp)"
        let version = await MainActor.run { UIDevice.current.systemVersion }
        var result = Result(
            device: machine(), iOS: version, modelID: installed.entry.id, promptVersion: set.promptVersion,
            setSha256: setSha256, started: isoNow(), finished: false, limit: options.limit, load: nil, error: nil,
            explain: [], read: []
        )
        if options.readingAdapter {
            // The adapter's size and SHA-256 are those of the file the app bundles, worked out here.
            guard let file = installed.readingAdapter, let bytes = try? Data(contentsOf: file) else {
                result.error = "G_RT_NO_ADAPTER"
                persist(result, to: folder, name: name)
                return result
            }
            result.readingAdapter = AdapterRecord(file: file.lastPathComponent, bytes: UInt64(bytes.count), sha256: sha256Hex(bytes))
        }
        let runtime = ModelRuntime()
        do {
            // A run of the reading adapter loads it, and leaves out the image encoder: it reads text only.
            result.load = try await runtime.load(installed, imageEncoder: !options.readingAdapter, readingAdapter: options.readingAdapter)
        } catch {
            result.error = String(describing: error)
            persist(result, to: folder, name: name)
            return result
        }
        persist(result, to: folder, name: name)
        // The first request after loading is the first one of the run; the others are not.
        var first = true

        for item in set.explain.items.prefix(options.limit ?? Int.max) {
            let before = availableMemory()
            let state = thermal()
            let isFirst = first
            first = false
            do {
                let report = try await runtime.generate(
                    GenerateRequest(system: set.explain.system, user: item.user, image: nil, maxTokens: set.explain.maxTokens),
                    onPiece: { _ in }
                )
                result.explain.append(ExplainRecord(id: item.id, afterLoad: isFirst, availableBefore: before, thermal: state, report: report, error: nil))
            } catch {
                result.explain.append(ExplainRecord(id: item.id, afterLoad: isFirst, availableBefore: before, thermal: state, report: nil, error: String(describing: error)))
            }
            persist(result, to: folder, name: name)
        }

        for document in set.read.documents.prefix(options.limit ?? Int.max) {
            let read = await loadDocument(document, setFolder: setFolder)
            for page in document.pages {
                let before = availableMemory()
                let state = thermal()
                let isFirst = first
                first = false
                guard let readDocument = read.document, read.error == nil, page.page >= 1, page.page <= readDocument.pages.count else {
                    result.read.append(failedRead(option: "A", document, page, textMs: read.ms, afterLoad: isFirst, availableBefore: before, thermal: state, error: read.error ?? "G_RT_NO_PAGE"))
                    persist(result, to: folder, name: name)
                    continue
                }
                let readPage = readDocument.pages[page.page - 1]
                guard let text = pageText(readPage.text.words, layout: set.read.textLayout), let form = set.read.forms[page.form] else {
                    result.read.append(failedRead(option: "A", document, page, textMs: read.ms, afterLoad: isFirst, availableBefore: before, thermal: state, error: "G_RT_NO_TEXT"))
                    persist(result, to: folder, name: name)
                    continue
                }
                let user = form.userTemplate.replacingOccurrences(of: "{{TEXT}}", with: text)
                do {
                    let report = try await runtime.generate(
                        GenerateRequest(system: set.read.system, user: user, image: nil, maxTokens: set.read.maxTokens, stopAtAnswerEnd: true, useReadingAdapter: options.readingAdapter),
                        onPiece: { _ in }
                    )
                    result.read.append(answeredRead(option: "A", document, page, readPage: readPage, textMs: read.ms, imagePixels: nil, afterLoad: isFirst, availableBefore: before, thermal: state, report: report))
                } catch {
                    result.read.append(failedRead(option: "A", document, page, textMs: read.ms, afterLoad: isFirst, availableBefore: before, thermal: state, error: String(describing: error)))
                }
                persist(result, to: folder, name: name)
            }
        }

        // A run of the reading adapter has no read with a picture: the adapter was trained on text.
        if !options.readingAdapter, installed.mmproj != nil, installed.entry.readsImages {
            let limit = options.limit ?? Int.max
            var pictured = 0
            documents: for document in set.read.documents {
                if pictured >= limit { break documents }
                let read = await loadDocument(document, setFolder: setFolder)
                for page in document.pages {
                    if pictured >= limit { break documents }
                    // Only a page that has a picture is read in option B.
                    guard let readDocument = read.document, read.error == nil, page.page >= 1, page.page <= readDocument.pages.count else { continue }
                    let readPage = readDocument.pages[page.page - 1]
                    guard let jpeg = readPage.jpeg else { continue }
                    pictured += 1
                    let before = availableMemory()
                    let state = thermal()
                    let isFirst = first
                    first = false
                    guard let picture = PageImage.upright(jpeg, maxPixels: DocumentReader.maxPixels),
                          let small = downscaled(picture, maxSide: set.read.imageMaxSide),
                          let text = pageText(readPage.text.words, layout: set.read.textLayout),
                          let form = set.read.forms[page.form]
                    else {
                        result.read.append(failedRead(option: "B", document, page, textMs: read.ms, afterLoad: isFirst, availableBefore: before, thermal: state, error: "G_RT_NO_PICTURE"))
                        persist(result, to: folder, name: name)
                        continue
                    }
                    let user = form.userTemplate.replacingOccurrences(of: "{{TEXT}}", with: text)
                    do {
                        let report = try await runtime.generate(
                            GenerateRequest(system: set.read.system, user: user, image: small, maxTokens: set.read.maxTokens, stopAtAnswerEnd: true),
                            onPiece: { _ in }
                        )
                        result.read.append(answeredRead(option: "B", document, page, readPage: readPage, textMs: read.ms, imagePixels: [small.width, small.height], afterLoad: isFirst, availableBefore: before, thermal: state, report: report))
                    } catch {
                        result.read.append(failedRead(option: "B", document, page, textMs: read.ms, afterLoad: isFirst, availableBefore: before, thermal: state, error: String(describing: error)))
                    }
                    persist(result, to: folder, name: name)
                }
            }
        }

        result.finished = true
        await runtime.unload()
        if let file = persist(result, to: folder, name: name) {
            log.notice("g-rt saved: \(file.path, privacy: .public)")
        }
        return result
    }

    /// Reads a document from its file in the set, timing the reading.
    private static func loadDocument(_ document: GateSet.Document, setFolder: URL) async -> DocumentRead {
        let started = ContinuousClock.now
        guard let data = try? Data(contentsOf: setFolder.appending(path: document.file)) else {
            return DocumentRead(document: nil, ms: milliseconds(since: started), error: "G_RT_NO_DOCUMENT")
        }
        let name = URL(fileURLWithPath: document.file).lastPathComponent
        let read = await DocumentReader().read(name: name, data: data)
        return DocumentRead(document: read, ms: milliseconds(since: started), error: read.refusal?.rawValue)
    }

    // MARK: Records

    private static func failedRead(option: String, _ document: GateSet.Document, _ page: GateSet.Page, textMs: Double, afterLoad: Bool, availableBefore: UInt64, thermal: String, error: String) -> ReadRecord {
        ReadRecord(
            option: option, document: document.id, kind: document.kind, page: page.page, form: page.form,
            textMs: textMs, pageSize: [], unit: "", source: "", words: [], imagePixels: nil,
            afterLoad: afterLoad, availableBefore: availableBefore, thermal: thermal, report: nil, error: error
        )
    }

    /// The page data shared by the gate and the synthetic training exporter.
    static func pageFields(_ page: PageText) -> (pageSize: [Double], source: String, words: [WordRecord]) {
        (
            pageSize: [Double(page.size.width), Double(page.size.height)],
            source: page.source.rawValue,
            words: page.words.map { word in
                WordRecord(
                    text: word.text,
                    box: [Double(word.box.minX), Double(word.box.minY), Double(word.box.width), Double(word.box.height)],
                    confidence: word.confidence
                )
            }
        )
    }

    private static func answeredRead(option: String, _ document: GateSet.Document, _ page: GateSet.Page, readPage: ReadPage, textMs: Double, imagePixels: [Int]?, afterLoad: Bool, availableBefore: UInt64, thermal: String, report: GenerateReport) -> ReadRecord {
        let fields = pageFields(readPage.text)
        return ReadRecord(
            option: option, document: document.id, kind: document.kind, page: page.page, form: page.form,
            textMs: textMs, pageSize: fields.pageSize, unit: readPage.text.unit.rawValue,
            source: fields.source, words: fields.words,
            imagePixels: imagePixels, afterLoad: afterLoad, availableBefore: availableBefore, thermal: thermal, report: report, error: nil
        )
    }

    /// A result with its error and the device, for a run that did not start.
    private static func failed(_ code: String, setSha256: String? = nil, limit: Int? = nil) async -> Result {
        let version = await MainActor.run { UIDevice.current.systemVersion }
        return Result(
            device: machine(), iOS: version, modelID: nil, promptVersion: nil, setSha256: setSha256,
            started: isoNow(), finished: false, limit: limit, load: nil, error: code, explain: [], read: []
        )
    }

    /// Writes the result as `<name>.json` in `folder`, atomically. A failure is logged, never shown.
    @discardableResult
    private static func persist(_ result: Result, to folder: URL, name: String) -> URL? {
        do {
            try FileManager.default.createDirectory(at: folder, withIntermediateDirectories: true)
            let encoder = JSONEncoder()
            encoder.outputFormatting = [.prettyPrinted, .sortedKeys]
            let file = folder.appending(path: "\(name).json")
            try encoder.encode(result).write(to: file, options: .atomic)
            return file
        } catch {
            log.error("g-rt not saved: \(error.localizedDescription, privacy: .public)")
            return nil
        }
    }

    // MARK: Entry point

    /// Runs the measurement from the set in the app's web folder and saves the results in Documents/g-rt,
    /// off the main thread, with the screen kept on while it runs. User-initiated, as a reader's own
    /// request to read or explain would be, so that the times are the ones a reader would wait.
    static func runAndSave() {
        Task.detached(priority: .userInitiated) {
            await MainActor.run { UIApplication.shared.isIdleTimerDisabled = true }
            await execute()
            await MainActor.run { UIApplication.shared.isIdleTimerDisabled = false }
            log.notice("g-rt finished")
        }
    }

    private static func execute() async {
        let folder = URL.documentsDirectory.appending(path: folderName)
        guard let options = parse(ProcessInfo.processInfo.arguments) else {
            persist(await failed("G_RT_BAD_OPTIONS"), to: folder, name: "failed-\(Int(Date().timeIntervalSince1970))")
            return
        }
        guard let setFolder = Bundle.main.resourceURL?.appending(path: "web/tools/g-rt", directoryHint: .isDirectory),
              FileManager.default.fileExists(atPath: setFolder.appending(path: "set.json").path)
        else {
            persist(await failed("G_RT_NO_SET", limit: options.limit), to: folder, name: "failed-\(Int(Date().timeIntervalSince1970))")
            return
        }
        guard let catalog = try? ModelCatalog.bundled(), let modelsFolder = ModelCatalog.bundledFolder else {
            persist(await failed("G_RT_NO_MODELS", limit: options.limit), to: folder, name: "failed-\(Int(Date().timeIntervalSince1970))")
            return
        }
        _ = await run(setFolder: setFolder, catalog: catalog, modelsFolder: modelsFolder, options: options, saveTo: folder)
    }

    // MARK: Small helpers

    private static func sha256Hex(_ data: Data) -> String {
        SHA256.hash(data: data).map { String(format: "%02x", $0) }.joined()
    }

    private static func isoNow() -> String {
        ISO8601DateFormatter().string(from: Date())
    }

    private static func milliseconds(since start: ContinuousClock.Instant) -> Double {
        let parts = (ContinuousClock.now - start).components
        return Double(parts.seconds) * 1_000 + Double(parts.attoseconds) / 1_000_000_000_000_000
    }

    /// What iOS says the app may still allocate, in bytes; 0 on the Simulator.
    private static func availableMemory() -> UInt64 {
        UInt64(max(0, os_proc_available_memory()))
    }

    private static func thermal() -> String {
        switch ProcessInfo.processInfo.thermalState {
        case .nominal: return "nominal"
        case .fair: return "fair"
        case .serious: return "serious"
        case .critical: return "critical"
        @unknown default: return "unknown"
        }
    }

    /// The machine identifier, such as "iPhone17,2"; "arm64" on a Simulator.
    private static func machine() -> String {
        var info = utsname()
        uname(&info)
        return withUnsafeBytes(of: info.machine) { bytes in
            String(decoding: bytes.prefix(while: { $0 != 0 }), as: UTF8.self)
        }
    }
}
#endif
