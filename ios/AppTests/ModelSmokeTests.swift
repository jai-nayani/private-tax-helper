// T-MOB-05a (D-128): the smoke run that a Debug build does on the owner's iPhone with -model-smoke,
// run here on the Simulator with the model files in ios/models: it must finish without an error
// and its result must be JSON. Needs the model files, so ios:test skips it and
// `corepack pnpm ios:model-test` runs it; a missing file is a failure. Synthetic data only. Debug
// builds only. Not reviewed or endorsed by the IRS.
#if DEBUG
import Foundation
import Testing
@testable import PrivateTaxHelper

@Suite("ModelSmokeTests")
struct ModelSmokeTests {
    private static let root = URL(fileURLWithPath: #filePath)
        .deletingLastPathComponent().deletingLastPathComponent().deletingLastPathComponent()

    @Test func theSmokeRunFinishesWithBothAnswersAndEncodesAsJSON() async throws {
        let folder = Self.root.appending(path: "ios/models")
        let catalog = try ModelCatalog.decode(Data(contentsOf: folder.appending(path: "models.json")))
        let installed = catalog.installed(in: folder)
        let hasQwen = installed.contains(where: { $0.entry.id == "qwen3.5-0.8b" })
        try #require(hasQwen, "ios/models must hold qwen3.5-0.8b (node ios/scripts/fetch-models.mjs qwen3.5-0.8b)")

        let result = await withModelLock { await ModelSmoke.run(catalog: catalog, folder: folder) }

        #expect(result.error == nil)
        #expect(result.modelID == "qwen3.5-0.8b")
        #expect(result.load != nil)
        #expect(result.explain != nil)
        #expect(result.read != nil, "qwen3.5-0.8b has an image encoder")
        #expect(!result.device.isEmpty)
        #expect(!result.iOS.isEmpty)
        #expect(result.explain?.text.isEmpty == false)

        let json = try JSONEncoder().encode(result)
        let decoded = try JSONDecoder().decode(ModelSmoke.Result.self, from: json)
        #expect(decoded.modelID == result.modelID)
        #expect(decoded.explain == result.explain)
        #expect(decoded.read == result.read)
        #expect(decoded.load == result.load)
    }
}
#endif
