// T-MOB-05b (D-120 i): the G-RT run on the real model, Qwen3.5-0.8B from ios/models, for one
// explanation and one document in each option. Needs the model files, so ios:test skips it and
// `corepack pnpm ios:model-test` runs it (on the Simulator's CPU). A missing file is a failure, never
// a skip. Synthetic data only. Debug builds only. Not reviewed or endorsed by the IRS.
#if DEBUG
import Foundation
import Testing
@testable import PrivateTaxHelper

@Suite("GateRunModelTests", .serialized)
struct GateRunModelTests {
    private static let root = URL(fileURLWithPath: #filePath)
        .deletingLastPathComponent().deletingLastPathComponent().deletingLastPathComponent()

    @Test func theRunAnswersOneItemInEachOptionAndSavesWhatItAnswered() async throws {
        let modelsFolder = Self.root.appending(path: "ios/models")
        let catalog = try ModelCatalog.decode(Data(contentsOf: modelsFolder.appending(path: "models.json")))
        let setFolder = try #require(Bundle.main.resourceURL?.appending(path: "web/tools/g-rt", directoryHint: .isDirectory))
        let saved = FileManager.default.temporaryDirectory.appending(path: "g-rt-test-\(UUID().uuidString)")
        let options = GateRun.Options(limit: 1, modelID: "qwen3.5-0.8b")

        let results = await withModelLock {
            await GateRun.run(setFolder: setFolder, catalog: catalog, modelsFolder: modelsFolder, options: options, saveTo: saved)
        }

        #expect(results.count == 1)
        let result = try #require(results.first)
        #expect(result.error == nil)
        #expect(result.finished)
        #expect(result.explain.count == 1)
        #expect(result.explain.first?.report != nil)
        let optionA = result.read.filter { $0.option == "A" }
        let optionB = result.read.filter { $0.option == "B" }
        #expect(optionA.count == 1)
        #expect(optionB.count == 1)
        #expect(optionA.allSatisfy { $0.report != nil && $0.error == nil })
        #expect(optionB.allSatisfy { $0.report != nil && $0.error == nil })
        // The picture the model saw is no larger than the set asks for (1024 pixels on its longest side).
        #expect(optionB.allSatisfy { ($0.imagePixels?.max() ?? 0) <= 1024 })

        // Exactly one file was saved, and it decodes to the returned result.
        let files = try FileManager.default.contentsOfDirectory(at: saved, includingPropertiesForKeys: nil)
        #expect(files.count == 1)
        let file = try #require(files.first)
        let decoded = try JSONDecoder().decode(GateRun.Result.self, from: Data(contentsOf: file))
        #expect(decoded == result)
        #expect(result.readingAdapter == nil, "a run without -g-rt-adapter records no adapter")
    }

    /// T-MOB-05d: `-g-rt-adapter` loads the reading adapter, reads every document as text with it,
    /// reads no page with a picture, and records the adapter the app computed from its bundled file.
    @Test func aRunOfTheReadingAdapterReadsTextOnlyAndRecordsTheAdapter() async throws {
        let modelsFolder = Self.root.appending(path: "ios/models")
        let catalog = try ModelCatalog.decode(Data(contentsOf: modelsFolder.appending(path: "models.json")))
        let pinned = try #require(catalog.models.first { $0.id == "qwen3.5-0.8b" }?.readingAdapter)
        let setFolder = try #require(Bundle.main.resourceURL?.appending(path: "web/tools/g-rt", directoryHint: .isDirectory))
        let saved = FileManager.default.temporaryDirectory.appending(path: "g-rt-test-\(UUID().uuidString)")
        defer { _ = try? FileManager.default.removeItem(at: saved) }
        let options = GateRun.Options(limit: 2, modelID: "qwen3.5-0.8b", readingAdapter: true)

        let results = await withModelLock {
            await GateRun.run(setFolder: setFolder, catalog: catalog, modelsFolder: modelsFolder, options: options, saveTo: saved)
        }

        #expect(results.count == 1)
        let result = try #require(results.first)
        #expect(result.error == nil)
        #expect(result.finished)

        let adapter = try #require(result.readingAdapter, "the run records the adapter it used")
        #expect(adapter.file == "qwen3.5-0.8b-reading-d130h.gguf")
        #expect(adapter.sha256 == "3331c0a1beba6c710b0a84bde47c400004c3b69f9a29156b93a40ea076bf01d1")
        #expect(adapter.sha256 == pinned.sha256, "the app's own SHA-256 is the one the catalogue pins")
        #expect(adapter.bytes == pinned.bytes)

        let load = try #require(result.load)
        #expect(load.readingAdapter)
        #expect(!load.imageEncoder)

        #expect(result.explain.count == 2)
        #expect(result.explain.allSatisfy { $0.report != nil && $0.error == nil })
        #expect(!result.read.isEmpty)
        #expect(result.read.allSatisfy { $0.option == "A" }, "no read with a picture")
        #expect(result.read.allSatisfy { $0.report != nil && $0.error == nil })

        let files = try FileManager.default.contentsOfDirectory(at: saved, includingPropertiesForKeys: nil)
        #expect(files.count == 1)
        let file = try #require(files.first)
        #expect(file.lastPathComponent.hasPrefix("qwen3.5-0.8b-reading-adapter-"))
        let decoded = try JSONDecoder().decode(GateRun.Result.self, from: Data(contentsOf: file))
        #expect(decoded == result)
    }
}
#endif
