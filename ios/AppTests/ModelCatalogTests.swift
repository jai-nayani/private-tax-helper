// T-MOB-05a (D-128 h): the model catalog: a good one is read, each bad shape is refused, the one
// the app was built with is the repository's ios/models/models.json, and which models count as
// installed (every file present at its exact size). No model file is needed. Synthetic data only.
// Not reviewed or endorsed by the IRS.
import Foundation
import Testing
@testable import PrivateTaxHelper

@Suite("ModelCatalogTests")
struct ModelCatalogTests {
    private static let root = URL(fileURLWithPath: #filePath)
        .deletingLastPathComponent().deletingLastPathComponent().deletingLastPathComponent()

    /// A model entry as JSON: one file for each role, named `<id>-<index>.gguf`, of 100 + index bytes.
    private static func model(id: String, readsImages: Bool = false, roles: [String] = ["model"]) -> [String: Any] {
        var files: [[String: Any]] = []
        for (index, role) in roles.enumerated() {
            files.append([
                "role": role,
                "file": "\(id)-\(index).gguf",
                "bytes": 100 + index,
                "sha256": String(repeating: "a", count: 64),
                "url": "https://example.invalid/\(id)-\(index).gguf",
            ])
        }
        return [
            "id": id, "name": "Model \(id)", "licence": "Test", "readsImages": readsImages,
            "assistantPrefix": id == "a" ? "<think>\n\n</think>\n\n" : "", "files": files,
        ]
    }

    private static func catalog(_ models: [[String: Any]]) throws -> Data {
        let object: [String: Any] = ["note": "a test catalog", "models": models]
        return try JSONSerialization.data(withJSONObject: object)
    }

    // MARK: Reading a catalog

    @Test func readsAGoodCatalogAndIgnoresKeysItDoesNotUse() throws {
        let data = try Self.catalog([
            Self.model(id: "a", readsImages: true, roles: ["model", "mmproj"]),
            Self.model(id: "b"),
        ])
        let catalog = try ModelCatalog.decode(data)
        #expect(catalog.models.map(\.id) == ["a", "b"])
        #expect(catalog.models[0].readsImages)
        #expect(catalog.models[0].assistantPrefix == "<think>\n\n</think>\n\n")
        #expect(catalog.models[0].files.map(\.role) == ["model", "mmproj"])
        #expect(catalog.models[0].files.map(\.bytes) == [100, 101])
        #expect(catalog.models[1].assistantPrefix.isEmpty)
        #expect(catalog.models[1].files.count == 1)
    }

    @Test func refusesEachBadShape() throws {
        var bad: [(String, Data)] = []
        bad.append(("not JSON", Data("not json".utf8)))
        bad.append(("a list, not an object", Data("[]".utf8)))
        bad.append(("a model missing keys", Data(#"{"models": [{"id": "a"}]}"#.utf8)))
        bad.append(("a model with no file for the model", try Self.catalog([Self.model(id: "a", roles: ["mmproj"])])))
        bad.append(("a model with no files at all", try Self.catalog([Self.model(id: "a", roles: [])])))
        bad.append(("two files for the model", try Self.catalog([Self.model(id: "a", roles: ["model", "model"])])))
        bad.append(("two image encoders", try Self.catalog([Self.model(id: "a", readsImages: true, roles: ["model", "mmproj", "mmproj"])])))
        bad.append(("reads images without an image encoder", try Self.catalog([Self.model(id: "a", readsImages: true)])))
        bad.append(("one good model and one bad", try Self.catalog([Self.model(id: "a"), Self.model(id: "b", roles: ["model", "model"])])))
        for (what, data) in bad {
            #expect(throws: ModelError.catalogBad, "\(what)") { _ = try ModelCatalog.decode(data) }
        }
    }

    @Test func theCatalogTheAppWasBuiltWithIsTheRepositorysModelsJSON() throws {
        let bundled = try ModelCatalog.bundled()
        let file = try Data(contentsOf: Self.root.appending(path: "ios/models/models.json"))
        let repository = try ModelCatalog.decode(file)
        #expect(bundled == repository)
        #expect(bundled.models.map(\.id).contains("qwen3.5-0.8b"))
    }

    // MARK: Which models are installed

    @Test func noModelIsInstalledInAFolderWithNoneOfTheFiles() throws {
        let catalog = try ModelCatalog.bundled()
        let folder = Self.root.appending(path: "tests/documents/dev/pdf")
        #expect(catalog.installed(in: folder).isEmpty)
    }

    @Test func aModelIsInstalledWhenEveryFileIsThereAtItsExactSize() throws {
        let catalog = try ModelCatalog.decode(Self.catalog([
            Self.model(id: "a", readsImages: true, roles: ["model", "mmproj"]),
            Self.model(id: "b"),
            Self.model(id: "c", roles: ["model"]),
        ]))
        let folder = FileManager.default.temporaryDirectory.appending(path: "models-\(UUID().uuidString)")
        try FileManager.default.createDirectory(at: folder, withIntermediateDirectories: true)
        defer { _ = try? FileManager.default.removeItem(at: folder) }
        try Data(count: 100).write(to: folder.appending(path: "a-0.gguf"))
        try Data(count: 101).write(to: folder.appending(path: "a-1.gguf"))
        try Data(count: 99).write(to: folder.appending(path: "b-0.gguf"))   // one byte short
        // c-0.gguf is not there at all.

        let installed = catalog.installed(in: folder)
        #expect(installed.map(\.entry.id) == ["a"])
        #expect(installed.first?.model.lastPathComponent == "a-0.gguf")
        #expect(installed.first?.mmproj?.lastPathComponent == "a-1.gguf")

        try Data(count: 100).write(to: folder.appending(path: "b-0.gguf"))
        let both = catalog.installed(in: folder)
        #expect(both.map(\.entry.id) == ["a", "b"], "in the catalog's order")
        #expect(both.last?.mmproj == nil)
    }

    @Test func aFileThatCannotBeReadHasNoSize() {
        #expect(ModelCatalog.fileSize(Self.root.appending(path: "ios/models/no-such-file.gguf")) == nil)
        #expect(ModelCatalog.fileSize(Self.root.appending(path: "ios/models/models.json")) != nil)
    }
}
