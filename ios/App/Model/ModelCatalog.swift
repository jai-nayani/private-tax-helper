// T-MOB-05a (D-128 h): the list of models the app may bundle, read from ios/models/models.json,
// and which of them are present with every file at its exact size. Reading a file's size is the
// only thing done to a model file here; nothing is written. Not reviewed or endorsed by the IRS.
import Foundation

struct ModelFile: Decodable, Sendable, Equatable {
    /// "model" for the language model, "mmproj" for its image encoder.
    let role: String
    let file: String
    let sha256: String
    let bytes: UInt64
}

/// A LoRA adapter built in this repository (T-MOB-05d, D-130 b): it is not one of a model's files,
/// has no address and is never fetched. The catalogue's "built" note is not read here.
struct AdapterFile: Decodable, Sendable, Equatable {
    let file: String
    let bytes: UInt64
    let sha256: String
}

struct ModelEntry: Decodable, Sendable, Equatable {
    let id: String
    let name: String
    let licence: String
    let readsImages: Bool
    /// Text the model's answer starts with, which the chat template leaves out (D-128 j); it is
    /// added to the prompt so that the answer begins at once.
    let assistantPrefix: String
    let files: [ModelFile]
    /// The adapter the app attaches while it reads a page from its text, if the model has one.
    var readingAdapter: AdapterFile?
}

/// A model whose files are all present at their exact sizes.
struct InstalledModel: Sendable {
    let entry: ModelEntry
    let model: URL
    let mmproj: URL?
    /// The reading adapter's file, only when the entry has one and the file is in the folder at
    /// exactly its size. A model without it is still installed.
    var readingAdapter: URL?
}

struct ModelCatalog: Decodable, Sendable, Equatable {
    let models: [ModelEntry]

    /// Reads a catalog. Not JSON, or a model with no "model" file, with more than one "model" or
    /// "mmproj" file, that reads images but has no "mmproj" file, or whose reading adapter has the
    /// name of one of its files, is `catalogBad`.
    static func decode(_ data: Data) throws(ModelError) -> ModelCatalog {
        let catalog: ModelCatalog
        do {
            catalog = try JSONDecoder().decode(ModelCatalog.self, from: data)
        } catch {
            throw .catalogBad
        }
        for entry in catalog.models {
            let models = entry.files.filter { $0.role == "model" }.count
            let encoders = entry.files.filter { $0.role == "mmproj" }.count
            guard models == 1, encoders <= 1, !entry.readsImages || encoders == 1 else { throw .catalogBad }
            if let adapter = entry.readingAdapter, entry.files.contains(where: { $0.file == adapter.file }) {
                throw .catalogBad
            }
        }
        return catalog
    }

    /// The folder the app holds the models in: "models" among its resources.
    static var bundledFolder: URL? {
        Bundle.main.resourceURL?.appending(path: "models", directoryHint: .isDirectory)
    }

    /// The catalog the app was built with.
    static func bundled() throws(ModelError) -> ModelCatalog {
        guard let folder = bundledFolder, let data = try? Data(contentsOf: folder.appending(path: "models.json")) else {
            throw .notBundled
        }
        return try decode(data)
    }

    /// The size of a file in bytes, or nil if it cannot be read.
    static func fileSize(_ url: URL) -> UInt64? {
        guard let size = (try? url.resourceValues(forKeys: [.fileSizeKey]))?.fileSize else { return nil }
        return UInt64(exactly: size)
    }

    /// The models whose every file is in `folder` with exactly the size the catalog gives, in the
    /// catalog's order. A reading adapter does not decide whether a model is installed: it is set
    /// on the result only when its file is there at its exact size.
    func installed(in folder: URL) -> [InstalledModel] {
        models.compactMap { (entry: ModelEntry) -> InstalledModel? in
            for file in entry.files where Self.fileSize(folder.appending(path: file.file)) != file.bytes {
                return nil
            }
            guard let model = entry.files.first(where: { $0.role == "model" }) else { return nil }
            let mmproj = entry.files.first(where: { $0.role == "mmproj" })
            let adapter = entry.readingAdapter.flatMap { adapter -> URL? in
                let url = folder.appending(path: adapter.file)
                return Self.fileSize(url) == adapter.bytes ? url : nil
            }
            return InstalledModel(
                entry: entry,
                model: folder.appending(path: model.file),
                mmproj: mmproj.map { folder.appending(path: $0.file) },
                readingAdapter: adapter
            )
        }
    }
}
