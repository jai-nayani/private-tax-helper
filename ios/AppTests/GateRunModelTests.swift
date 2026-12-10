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
    }
}
#endif
