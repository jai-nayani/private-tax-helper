// T-MOB-05a (D-128): the model runtime run on the real model, Qwen3.5-0.8B from ios/models, on the
// Simulator's CPU. These need the model files, which a clean clone does not have, so ios:test skips
// them and `corepack pnpm ios:model-test` runs them. A missing file is a failure, never a skip.
// Only synthetic text and a synthetic page are given to the model. Debug builds only, because the
// texts and the page are ModelSmoke's. Not reviewed or endorsed by the IRS.
#if DEBUG
import CryptoKit
import Foundation
import os
import Testing
@testable import PrivateTaxHelper

/// One test at a time holds the model. Suites run in parallel, and a model is too big, and the
/// runtime's global setup too shared, for two to run at once.
actor ModelTestLock {
    static let shared = ModelTestLock()
    private var held = false
    private var waiting: [CheckedContinuation<Void, Never>] = []

    func acquire() async {
        if held {
            await withCheckedContinuation { (continuation: CheckedContinuation<Void, Never>) in
                waiting.append(continuation)
            }
        } else {
            held = true
        }
    }

    func release() {
        if waiting.isEmpty {
            held = false
        } else {
            waiting.removeFirst().resume()
        }
    }
}

/// Runs `body` holding the model lock.
func withModelLock<T>(_ body: () async throws -> T) async rethrows -> T {
    await ModelTestLock.shared.acquire()
    do {
        let result = try await body()
        await ModelTestLock.shared.release()
        return result
    } catch {
        await ModelTestLock.shared.release()
        throw error
    }
}

@Suite("ModelRuntimeTests", .serialized)
struct ModelRuntimeTests {
    private static let root = URL(fileURLWithPath: #filePath)
        .deletingLastPathComponent().deletingLastPathComponent().deletingLastPathComponent()
    private static let modelsFolder = root.appending(path: "ios/models")

    /// The Qwen model with both of its files. A missing file fails the test.
    private static func qwen() throws -> InstalledModel {
        let catalog = try ModelCatalog.decode(Data(contentsOf: modelsFolder.appending(path: "models.json")))
        let found = catalog.installed(in: modelsFolder).first { $0.entry.id == "qwen3.5-0.8b" }
        return try #require(found, "ios/models must hold qwen3.5-0.8b, both files at their exact sizes (node ios/scripts/fetch-models.mjs qwen3.5-0.8b)")
    }

    private static func withoutEncoder(_ model: InstalledModel) -> InstalledModel {
        InstalledModel(entry: model.entry, model: model.model, mmproj: nil)
    }

    /// The Qwen model with its reading adapter too (T-MOB-05d). A missing adapter file fails the test.
    private static func qwenWithAdapter() throws -> InstalledModel {
        let installed = try qwen()
        try #require(installed.readingAdapter != nil, "ios/models must hold the reading adapter qwen3.5-0.8b-reading-d130h.gguf at its exact size (built by tools/finetune; not fetched)")
        return installed
    }

    /// A read of the synthetic page as the gate asks for it: the set's read prompt for a W-2 and the
    /// page's lines as text. Synthetic values only.
    private static func readRequest(useReadingAdapter: Bool) throws -> GenerateRequest {
        let folder = try #require(Bundle.main.resourceURL?.appending(path: "web/tools/g-rt", directoryHint: .isDirectory))
        let set = try JSONDecoder().decode(GateRun.GateSet.self, from: Data(contentsOf: folder.appending(path: "set.json")))
        let form = try #require(set.read.forms["W-2"])
        let user = form.userTemplate.replacingOccurrences(of: "{{TEXT}}", with: ModelSmoke.formLines.joined(separator: "\n"))
        return GenerateRequest(
            system: set.read.system, user: user, image: nil, maxTokens: min(set.read.maxTokens, 160),
            stopAtAnswerEnd: true, useReadingAdapter: useReadingAdapter
        )
    }

    private static func explain(maxTokens: Int) -> GenerateRequest {
        GenerateRequest(system: ModelSmoke.explainSystem, user: ModelSmoke.explainUser, image: nil, maxTokens: maxTokens)
    }

    private static func sha256(of url: URL) throws -> String {
        let handle = try FileHandle(forReadingFrom: url)
        defer { _ = try? handle.close() }
        var hasher = SHA256()
        while let chunk = try handle.read(upToCount: 1 << 20), !chunk.isEmpty {
            hasher.update(data: chunk)
        }
        return hasher.finalize().map { String(format: "%02x", $0) }.joined()
    }

    // MARK: The files

    @Test func theInstalledFilesAreTheOnesTheCatalogPins() throws {
        let installed = try Self.qwen()
        for file in installed.entry.files {
            let url = Self.modelsFolder.appending(path: file.file)
            #expect(ModelCatalog.fileSize(url) == file.bytes, "\(file.file): size")
            #expect(try Self.sha256(of: url) == file.sha256, "\(file.file): SHA-256")
        }
    }

    // MARK: Explaining

    @Test func loadsAndExplainsATraceInWholeCharactersThatEqualTheStreamedText() async throws {
        let installed = try Self.qwen()
        let modelFile = try #require(installed.entry.files.first(where: { $0.role == "model" }))
        let modelBytes = modelFile.bytes
        try await withModelLock {
            let runtime = ModelRuntime()
            let load = try await runtime.load(Self.withoutEncoder(installed))
            #if targetEnvironment(simulator)
            #expect(load.gpu == false, "the Simulator runs on the CPU")
            #endif
            #expect(load.modelID == "qwen3.5-0.8b")
            #expect(load.loadMs > 0)
            #expect(load.fileBytes == modelBytes)
            #expect(load.footprintAfter > 0)
            let id = await runtime.loadedModelID
            #expect(id == "qwen3.5-0.8b")

            let pieces = OSAllocatedUnfairLock(initialState: [String]())
            let report = try await runtime.generate(Self.explain(maxTokens: 64), onPiece: { piece in
                pieces.withLock { $0.append(piece) }
            })
            #expect(!report.text.isEmpty)
            #expect(!report.text.contains("<think>"), "the empty thinking block is part of the prompt, not the answer")
            #expect((1 ... 64).contains(report.generatedTokens))
            #expect(report.stopReason == .endOfText || report.stopReason == .maxTokens)
            #expect(report.promptTokens > 0)
            #expect(report.firstTokenMs != nil)
            #expect(report.promptMs > 0)
            #expect(report.footprintPeak > 0)
            let streamed = pieces.withLock { $0.joined() }
            #expect(streamed == report.text, "the pieces joined are the text")

            await runtime.unload()
            let after = await runtime.loadedModelID
            #expect(after == nil)
        }
    }

    @Test func theSameRequestGivesTheSameTextEveryTime() async throws {
        let installed = try Self.qwen()
        try await withModelLock {
            let runtime = ModelRuntime()
            _ = try await runtime.load(Self.withoutEncoder(installed))
            let first = try await runtime.generate(Self.explain(maxTokens: 48), onPiece: { _ in })
            let second = try await runtime.generate(Self.explain(maxTokens: 48), onPiece: { _ in })
            #expect(!first.text.isEmpty)
            #expect(first.text == second.text, "every request starts from an empty context and decodes greedily")
            #expect(first.promptTokens == second.promptTokens)
            await runtime.unload()
        }
    }

    @Test func aReadEmitsItsFirstObjectAndStops() async throws {
        let installed = try Self.qwen()
        try await withModelLock {
            let runtime = ModelRuntime()
            _ = try await runtime.load(Self.withoutEncoder(installed))
            let pieces = OSAllocatedUnfairLock(initialState: [String]())
            let report = try await runtime.generate(
                GenerateRequest(system: "Reply with exactly the JSON object from the user message.",
                                user: #"{"box1":"12.00"}"#,
                                image: nil, maxTokens: 48, stopAtAnswerEnd: true),
                onPiece: { piece in pieces.withLock { $0.append(piece) } }
            )
            #expect(report.stopReason == .endOfAnswer)
            #expect(report.text.last == "}")
            #expect(pieces.withLock { $0.joined() } == report.text)
            await runtime.unload()
        }
    }

    @Test func cancellingTheTaskStopsTheAnswer() async throws {
        let installed = try Self.qwen()
        try await withModelLock {
            let runtime = ModelRuntime()
            _ = try await runtime.load(Self.withoutEncoder(installed))
            let (stream, continuation) = AsyncStream.makeStream(of: String.self)
            let task = Task {
                // The stream ends with the answer, so the loop below cannot wait forever.
                defer { continuation.finish() }
                return try await runtime.generate(Self.explain(maxTokens: 400), onPiece: { piece in
                    continuation.yield(piece)
                })
            }
            for await _ in stream {
                task.cancel()
                break
            }
            let report = try await task.value
            #expect(report.stopReason == .cancelled)
            #expect(report.generatedTokens < 400)
            await runtime.unload()
        }
    }

    // MARK: Pictures

    @Test func aPictureNeedsTheImageEncoderAndGivesTheModelMorePositions() async throws {
        let installed = try Self.qwen()
        let form = await ModelSmoke.syntheticForm()
        try await withModelLock {
            let runtime = ModelRuntime()
            _ = try await runtime.load(Self.withoutEncoder(installed))
            let request = GenerateRequest(system: ModelSmoke.readSystem, user: ModelSmoke.readUser, image: form, maxTokens: 8)
            await #expect(throws: ModelError.noImageSupport) {
                _ = try await runtime.generate(request, onPiece: { _ in })
            }
            await runtime.unload()

            let load = try await runtime.load(installed)
            let bothFiles: UInt64 = installed.entry.files.reduce(0) { $0 + $1.bytes }
            #expect(load.fileBytes == bothFiles, "both files count")
            let textOnly = try await runtime.generate(
                GenerateRequest(system: ModelSmoke.readSystem, user: ModelSmoke.readUser, image: nil, maxTokens: 8),
                onPiece: { _ in }
            )
            let read = try await runtime.generate(
                GenerateRequest(system: ModelSmoke.readSystem, user: ModelSmoke.readUser, image: form, maxTokens: 80),
                onPiece: { _ in }
            )
            #expect(!read.text.isEmpty)
            #expect(read.promptTokens > textOnly.promptTokens, "the picture takes positions of its own")
            await runtime.unload()
        }
    }

    // MARK: The reading adapter (T-MOB-05d)

    @Test func theAdapterFileIsTheOneTheCatalogPins() throws {
        let installed = try Self.qwenWithAdapter()
        let pinned = try #require(installed.entry.readingAdapter)
        let url = try #require(installed.readingAdapter)
        #expect(url.lastPathComponent == pinned.file)
        #expect(ModelCatalog.fileSize(url) == pinned.bytes, "size")
        #expect(try Self.sha256(of: url) == pinned.sha256, "SHA-256")
    }

    @Test func loadsTheAdapterWithoutTheImageEncoderAndCountsTheModelAndTheAdapter() async throws {
        let installed = try Self.qwenWithAdapter()
        let adapterURL = try #require(installed.readingAdapter)
        let adapterBytes = try #require(ModelCatalog.fileSize(adapterURL))
        let modelFile = try #require(installed.entry.files.first(where: { $0.role == "model" }))
        try await withModelLock {
            let runtime = ModelRuntime()
            let load = try await runtime.load(installed, imageEncoder: false, readingAdapter: true)
            #expect(load.readingAdapter)
            #expect(!load.imageEncoder)
            #expect(load.fileBytes == modelFile.bytes + adapterBytes, "the model and the adapter, and no image encoder")
            let id = await runtime.loadedModelID
            #expect(id == "qwen3.5-0.8b")
            await runtime.unload()
            let after = await runtime.loadedModelID
            #expect(after == nil)
        }
    }

    @Test func explainingIsUnchangedByTheAdapterBeforeAndAfterAReadThatUsedIt() async throws {
        let installed = try Self.qwenWithAdapter()
        try await withModelLock {
            // What the model without the adapter explains.
            let plain = ModelRuntime()
            _ = try await plain.load(Self.withoutEncoder(installed))
            let expected = try await plain.generate(Self.explain(maxTokens: 48), onPiece: { _ in })
            await plain.unload()
            #expect(!expected.text.isEmpty)

            let runtime = ModelRuntime()
            _ = try await runtime.load(installed, imageEncoder: false, readingAdapter: true)
            let before = try await runtime.generate(Self.explain(maxTokens: 48), onPiece: { _ in })
            #expect(before.text == expected.text, "loaded with the adapter, an explanation runs without it")
            #expect(before.promptTokens == expected.promptTokens)

            let read = try await runtime.generate(try Self.readRequest(useReadingAdapter: true), onPiece: { _ in })
            #expect(!read.text.isEmpty)

            let after = try await runtime.generate(Self.explain(maxTokens: 48), onPiece: { _ in })
            #expect(after.text == expected.text, "after a read that used the adapter, it is detached again")
            #expect(after.promptTokens == expected.promptTokens)
            await runtime.unload()
        }
    }

    @Test func theSameReadGivesAnotherTextWithTheAdapterAndTheFirstOneAgainWithout() async throws {
        let installed = try Self.qwenWithAdapter()
        try await withModelLock {
            let runtime = ModelRuntime()
            _ = try await runtime.load(installed, imageEncoder: false, readingAdapter: true)
            let without = try await runtime.generate(try Self.readRequest(useReadingAdapter: false), onPiece: { _ in })
            let with = try await runtime.generate(try Self.readRequest(useReadingAdapter: true), onPiece: { _ in })
            #expect(!without.text.isEmpty)
            #expect(!with.text.isEmpty)
            #expect(with.text != without.text, "the adapter changes what the model writes for the same request")
            let again = try await runtime.generate(try Self.readRequest(useReadingAdapter: false), onPiece: { _ in })
            #expect(again.text == without.text, "a request without the flag runs without the adapter, whatever came before")
            await runtime.unload()
        }
    }

    @Test func theAdapterCannotBeAskedForWithNoneLoadedOrWithAPicture() async throws {
        let installed = try Self.qwenWithAdapter()
        let form = await ModelSmoke.syntheticForm()
        try await withModelLock {
            let runtime = ModelRuntime()
            _ = try await runtime.load(Self.withoutEncoder(installed))
            let read = try Self.readRequest(useReadingAdapter: true)
            await #expect(throws: ModelError.noReadingAdapter) {
                _ = try await runtime.generate(read, onPiece: { _ in })
            }
            await runtime.unload()

            // With the adapter and the image encoder both loaded, a picture is still never read with it.
            _ = try await runtime.load(installed, readingAdapter: true)
            let picture = GenerateRequest(system: ModelSmoke.readSystem, user: ModelSmoke.readUser, image: form, maxTokens: 8, useReadingAdapter: true)
            await #expect(throws: ModelError.noReadingAdapter) {
                _ = try await runtime.generate(picture, onPiece: { _ in })
            }
            await runtime.unload()
        }
    }

    @Test func loadingForTheAdapterOfAModelThatHasNoneFailsAndLeavesNothingLoaded() async throws {
        let installed = try Self.qwen()
        await withModelLock {
            let runtime = ModelRuntime()
            await #expect(throws: ModelError.noReadingAdapter) {
                _ = try await runtime.load(Self.withoutEncoder(installed), readingAdapter: true)
            }
            let id = await runtime.loadedModelID
            #expect(id == nil)
            await #expect(throws: ModelError.notLoaded) {
                _ = try await runtime.generate(Self.explain(maxTokens: 4), onPiece: { _ in })
            }
        }
    }

    @Test func aFileThatIsNotAnAdapterFailsToLoadAndLeavesNothingLoaded() async throws {
        let installed = try Self.qwen()
        let pdf = Self.root.appending(path: "tests/documents/dev/pdf/w2-grid-01.pdf")
        let notAnAdapter = InstalledModel(entry: installed.entry, model: installed.model, mmproj: nil, readingAdapter: pdf)
        await withModelLock {
            let runtime = ModelRuntime()
            await #expect(throws: ModelError.adapterFailed) {
                _ = try await runtime.load(notAnAdapter, readingAdapter: true)
            }
            let id = await runtime.loadedModelID
            #expect(id == nil)
        }
    }

    // MARK: Unloading

    @Test func afterUnloadingNothingCanBeAskedOfIt() async throws {
        let installed = try Self.qwen()
        try await withModelLock {
            let runtime = ModelRuntime()
            _ = try await runtime.load(Self.withoutEncoder(installed))
            await runtime.unload()
            await #expect(throws: ModelError.notLoaded) {
                _ = try await runtime.generate(Self.explain(maxTokens: 4), onPiece: { _ in })
            }
        }
    }
}
#endif
