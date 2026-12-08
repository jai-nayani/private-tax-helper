// T-MOB-05a (D-128): the runtime's failures that need no model file: asking before anything is
// loaded, a model file that is not there, and a file that is not a model (a synthetic PDF, which
// llama.cpp must refuse without crashing). Not reviewed or endorsed by the IRS.
import Foundation
import Testing
@testable import PrivateTaxHelper

@Suite("ModelRuntimeErrorTests")
struct ModelRuntimeErrorTests {
    private static let root = URL(fileURLWithPath: #filePath)
        .deletingLastPathComponent().deletingLastPathComponent().deletingLastPathComponent()

    private static let entry = ModelEntry(id: "test", name: "Test", licence: "Test", readsImages: false, assistantPrefix: "", files: [])

    @Test func generatingBeforeAnythingIsLoadedIsRefused() async {
        let runtime = ModelRuntime()
        await #expect(throws: ModelError.notLoaded) {
            _ = try await runtime.generate(GenerateRequest(system: "s", user: "u", image: nil, maxTokens: 1), onPiece: { _ in })
        }
        let loaded = await runtime.loadedModelID
        #expect(loaded == nil)
    }

    @Test func aModelFileThatIsNotThereIsMissing() async {
        let runtime = ModelRuntime()
        let missing = InstalledModel(entry: Self.entry, model: Self.root.appending(path: "ios/models/no-such-file.gguf"), mmproj: nil)
        await #expect(throws: ModelError.fileMissing) {
            _ = try await runtime.load(missing)
        }
        let loaded = await runtime.loadedModelID
        #expect(loaded == nil)
    }

    @Test func anImageEncoderFileThatIsNotThereIsMissingToo() async {
        let runtime = ModelRuntime()
        let pdf = Self.root.appending(path: "tests/documents/dev/pdf/w2-grid-01.pdf")
        let installed = InstalledModel(entry: Self.entry, model: pdf, mmproj: Self.root.appending(path: "ios/models/no-such-encoder.gguf"))
        await #expect(throws: ModelError.fileMissing) {
            _ = try await runtime.load(installed)
        }
    }

    @Test func aFileThatIsNotAModelFailsToLoadAndLeavesNothingLoaded() async {
        let runtime = ModelRuntime()
        let pdf = InstalledModel(entry: Self.entry, model: Self.root.appending(path: "tests/documents/dev/pdf/w2-grid-01.pdf"), mmproj: nil)
        await #expect(throws: ModelError.loadFailed) {
            _ = try await runtime.load(pdf)
        }
        let loaded = await runtime.loadedModelID
        #expect(loaded == nil)
        await #expect(throws: ModelError.notLoaded) {
            _ = try await runtime.generate(GenerateRequest(system: "s", user: "u", image: nil, maxTokens: 1), onPiece: { _ in })
        }
    }
}
