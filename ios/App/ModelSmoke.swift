// T-MOB-05a (D-128): a Debug build launched with -model-smoke loads the first bundled model, has it
// explain a fixed synthetic trace and read a fixed synthetic page, and saves the times, the memory
// figures and both answers in the app's Documents/model-smoke folder, for the owner to pull off an
// iPhone (ios/README.md). Synthetic data only. A Release build contains none of this. Not reviewed
// or endorsed by the IRS.
#if DEBUG
import CoreGraphics
import Foundation
import os
import UIKit

enum ModelSmoke {
    struct Result: Codable, Sendable {
        var device: String
        var iOS: String
        var modelID: String?
        var load: LoadReport?
        var explain: GenerateReport?
        var read: GenerateReport?
        /// The `ModelError` code that stopped the run, if one did.
        var error: String?
    }

    static let explainSystem = "You explain a tax estimate in plain words, using only the facts given. Give no advice. Use only numbers that appear in the facts. At most 100 words."
    static let explainUser = "Facts (tax year 2026, filing status single):\n- Wages: 52000.00\n- Taxable interest: 310.00\n- Total income: 52310.00\n- Standard deduction: 16100.00\n- Taxable income: 36210.00\n- Tax: 4105.00\n- Total tax: 4105.00\nExplain how the total tax follows from these facts."
    static let readSystem = "You read a US tax form from a picture. Answer only with JSON."
    static let readUser = "This is a Form W-2. Give the amounts in box 1 (wages, tips, other compensation) and box 2 (federal income tax withheld), exactly as printed, as {\"box1\": \"...\", \"box2\": \"...\"}."

    /// The lines of the synthetic page, top to bottom.
    static let formLines = [
        "Form W-2 Wage and Tax Statement 2026",
        "SYNTHETIC TEST DATA - NOT A REAL FORM",
        "1 Wages, tips, other compensation",
        "87908.29",
        "2 Federal income tax withheld",
        "16702.58",
    ]

    /// A page picture, 1200 x 700 pixels: black text on white, obviously fake.
    @MainActor
    static func syntheticForm() -> CGImage {
        let format = UIGraphicsImageRendererFormat()
        format.scale = 1
        let size = CGSize(width: 1200, height: 700)
        let renderer = UIGraphicsImageRenderer(size: size, format: format)
        let image = renderer.image { context in
            UIColor.white.setFill()
            context.fill(CGRect(origin: .zero, size: size))
            let attributes: [NSAttributedString.Key: Any] = [
                .font: UIFont.systemFont(ofSize: 34),
                .foregroundColor: UIColor.black,
            ]
            for (index, line) in formLines.enumerated() {
                (line as NSString).draw(at: CGPoint(x: 40, y: 40 + 70 * CGFloat(index)), withAttributes: attributes)
            }
        }
        guard let cgImage = image.cgImage else { preconditionFailure("the renderer gave a picture with no CGImage") }
        return cgImage
    }

    /// The first model whose files are all in `folder`: load it, explain, read the page if the
    /// model has an image encoder, unload. A `ModelError` stops the run and goes into `error`.
    static func run(catalog: ModelCatalog, folder: URL) async -> Result {
        var result = await blank()
        guard let installed = catalog.installed(in: folder).first else {
            result.error = ModelError.fileMissing.rawValue
            return result
        }
        result.modelID = installed.entry.id
        let runtime = ModelRuntime()
        do {
            result.load = try await runtime.load(installed)
            result.explain = try await runtime.generate(
                GenerateRequest(system: explainSystem, user: explainUser, image: nil, maxTokens: 160),
                onPiece: { _ in }
            )
            if installed.mmproj != nil {
                let form = await syntheticForm()
                result.read = try await runtime.generate(
                    GenerateRequest(system: readSystem, user: readUser, image: form, maxTokens: 80, stopAtAnswerEnd: true),
                    onPiece: { _ in }
                )
            }
        } catch {
            result.error = String(describing: error)
        }
        await runtime.unload()
        return result
    }

    /// Runs on the models bundled in the app and saves the result, off the main thread.
    static func runAndSave() {
        Task.detached(priority: .utility) {
            let log = Logger(subsystem: "PrivateTaxHelper", category: "ModelSmoke")
            var result: Result
            do {
                let catalog = try ModelCatalog.bundled()
                guard let folder = ModelCatalog.bundledFolder else { throw ModelError.notBundled }
                result = await ModelSmoke.run(catalog: catalog, folder: folder)
            } catch {
                result = await ModelSmoke.blank()
                result.error = String(describing: error)
            }
            do {
                let folder = URL.documentsDirectory.appending(path: "model-smoke")
                try FileManager.default.createDirectory(at: folder, withIntermediateDirectories: true)
                let encoder = JSONEncoder()
                encoder.outputFormatting = [.prettyPrinted, .sortedKeys]
                let file = folder.appending(path: "result-\(Int(Date().timeIntervalSince1970)).json")
                try encoder.encode(result).write(to: file)
                log.notice("model smoke saved: \(file.path, privacy: .public)")
            } catch {
                log.error("model smoke not saved: \(error.localizedDescription, privacy: .public)")
            }
        }
    }

    /// A result with the device and the iOS version and nothing else.
    private static func blank() async -> Result {
        let version = await MainActor.run { UIDevice.current.systemVersion }
        return Result(device: machine(), iOS: version, modelID: nil, load: nil, explain: nil, read: nil, error: nil)
    }

    /// The machine identifier, such as "iPhone17,3"; "arm64" on a Simulator.
    private static func machine() -> String {
        var info = utsname()
        uname(&info)
        return withUnsafeBytes(of: info.machine) { bytes in
            String(decoding: bytes.prefix(while: { $0 != 0 }), as: UTF8.self)
        }
    }
}
#endif
