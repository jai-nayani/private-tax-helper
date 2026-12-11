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
    private static func model(id: String, readsImages: Bool = false, roles: [String] = ["model"], adapter: [String: Any]? = nil) -> [String: Any] {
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
        var entry: [String: Any] = [
            "id": id, "name": "Model \(id)", "licence": "Test", "readsImages": readsImages,
            "assistantPrefix": id == "a" ? "<think>\n\n</think>\n\n" : "", "files": files,
        ]
        if let adapter { entry["readingAdapter"] = adapter }
        return entry
    }

    /// A reading adapter as the catalogue gives it: no address, and a note that is not read.
    private static func adapter(file: String = "a-adapter.gguf", bytes: Int = 7) -> [String: Any] {
        ["file": file, "bytes": bytes, "sha256": String(repeating: "b", count: 64), "built": "a test"]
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

    @Test func readsTheReadingAdapterOfAModelThatHasOneAndNoneForTheRest() throws {
        let data = try Self.catalog([Self.model(id: "a", adapter: Self.adapter()), Self.model(id: "b")])
        let catalog = try ModelCatalog.decode(data)
        #expect(catalog.models[0].readingAdapter == AdapterFile(file: "a-adapter.gguf", bytes: 7, sha256: String(repeating: "b", count: 64)))
        #expect(catalog.models[1].readingAdapter == nil)
        #expect(catalog.models[0].files.map(\.file) == ["a-0.gguf"], "an adapter is not one of the model's files")
    }

    @Test func refusesAReadingAdapterWithTheNameOfOneOfTheModelsFiles() throws {
        var bad: [(String, Data)] = []
        bad.append(("the adapter is the model file", try Self.catalog([Self.model(id: "a", adapter: Self.adapter(file: "a-0.gguf"))])))
        bad.append(("the adapter is the image encoder", try Self.catalog([
            Self.model(id: "a", readsImages: true, roles: ["model", "mmproj"], adapter: Self.adapter(file: "a-1.gguf")),
        ])))
        bad.append(("one good model and one with the clash", try Self.catalog([
            Self.model(id: "b", adapter: Self.adapter(file: "b-adapter.gguf")),
            Self.model(id: "a", adapter: Self.adapter(file: "a-0.gguf")),
        ])))
        for (what, data) in bad {
            #expect(throws: ModelError.catalogBad, "\(what)") { _ = try ModelCatalog.decode(data) }
        }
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

    @Test func theBundledCatalogGivesTheReadingAdapterToQwenAlone() throws {
        let bundled = try ModelCatalog.bundled()
        let qwen = try #require(bundled.models.first { $0.id == "qwen3.5-0.8b" })
        #expect(qwen.readingAdapter != nil)
        #expect(bundled.models.filter { $0.readingAdapter != nil }.map(\.id) == ["qwen3.5-0.8b"])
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

    @Test func aReadingAdapterIsSetOnAnInstalledModelOnlyWhenItsFileIsThereAtItsExactSize() throws {
        let catalog = try ModelCatalog.decode(Self.catalog([Self.model(id: "a", adapter: Self.adapter(bytes: 7))]))
        let folder = FileManager.default.temporaryDirectory.appending(path: "models-\(UUID().uuidString)")
        try FileManager.default.createDirectory(at: folder, withIntermediateDirectories: true)
        defer { _ = try? FileManager.default.removeItem(at: folder) }
        try Data(count: 100).write(to: folder.appending(path: "a-0.gguf"))

        // The adapter's file is not there: the model is installed all the same, without it.
        let without = catalog.installed(in: folder)
        #expect(without.map(\.entry.id) == ["a"])
        #expect(without.first?.readingAdapter == nil)

        // The wrong size: still installed, still without it.
        try Data(count: 8).write(to: folder.appending(path: "a-adapter.gguf"))
        let wrong = catalog.installed(in: folder)
        #expect(wrong.map(\.entry.id) == ["a"])
        #expect(wrong.first?.readingAdapter == nil)

        // Its exact size: the model has it.
        try Data(count: 7).write(to: folder.appending(path: "a-adapter.gguf"))
        let with = catalog.installed(in: folder)
        #expect(with.map(\.entry.id) == ["a"])
        #expect(with.first?.readingAdapter?.lastPathComponent == "a-adapter.gguf")
        #expect(with.first?.model.lastPathComponent == "a-0.gguf")
        #expect(with.first?.mmproj == nil)
    }

    @Test func aModelWithNoReadingAdapterInItsEntryHasNone() throws {
        let catalog = try ModelCatalog.decode(Self.catalog([Self.model(id: "b")]))
        let folder = FileManager.default.temporaryDirectory.appending(path: "models-\(UUID().uuidString)")
        try FileManager.default.createDirectory(at: folder, withIntermediateDirectories: true)
        defer { _ = try? FileManager.default.removeItem(at: folder) }
        try Data(count: 100).write(to: folder.appending(path: "b-0.gguf"))
        try Data(count: 7).write(to: folder.appending(path: "a-adapter.gguf"))   // a file nothing names
        #expect(catalog.installed(in: folder).first?.readingAdapter == nil)
    }

    @Test func aFileThatCannotBeReadHasNoSize() {
        #expect(ModelCatalog.fileSize(Self.root.appending(path: "ios/models/no-such-file.gguf")) == nil)
        #expect(ModelCatalog.fileSize(Self.root.appending(path: "ios/models/models.json")) != nil)
    }
}
