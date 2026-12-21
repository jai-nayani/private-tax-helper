// T-MOB-06 (D-131): one page read by the model for the app's screens. The model only proposes: its
// answer goes back to the page, where the reading guard keeps what it may (packages/reading). The
// model is loaded on the first read, with its reading adapter and without the image encoder
// (option A, D-120 d), and freed when iOS asks for memory or the app leaves the foreground. A read
// runs on the model's own queue from start to end, so two reads never mix. Nothing here logs,
// writes or keeps what a page holds. Not reviewed or endorsed by the IRS.
import CoreGraphics
import Foundation

actor ModelReader {
    /// The app's model (D-131: Qwen3.5-0.8B with round three's reading adapter).
    static let modelID = "qwen3.5-0.8b"

    private let catalog: @Sendable () throws(ModelError) -> ModelCatalog
    private let folder: URL?
    private let runtime = ModelRuntime()

    /// The tests pass their own catalog and folder.
    init(
        catalog: @escaping @Sendable () throws(ModelError) -> ModelCatalog = { () throws(ModelError) -> ModelCatalog in try ModelCatalog.bundled() },
        folder: URL? = ModelCatalog.bundledFolder
    ) {
        self.catalog = catalog
        self.folder = folder
    }

    /// Reads one page: `user` with its one "{{TEXT}}" replaced by the page's text. A layout the
    /// app does not know is `badRequest`, before anything is loaded.
    func read(words: [Word], system: String, user: String, maxTokens: Int, layout: String) async throws(ModelError) -> GenerateReport {
        guard let text = ModelPageText.pageText(words, layout: layout) else { throw .badRequest }
        guard let folder, let installed = try catalog().installed(in: folder).first(where: { $0.entry.id == Self.modelID && $0.readingAdapter != nil }) else {
            throw .notBundled
        }
        let request = GenerateRequest(
            system: system,
            user: user.replacingOccurrences(of: "{{TEXT}}", with: text),
            image: nil,
            maxTokens: maxTokens,
            stopAtAnswerEnd: true,
            useReadingAdapter: true
        )
        return try await runtime.read(installed, request)
    }

    /// Frees the model; the next read loads it again.
    func unload() async {
        await runtime.unload()
    }
}

extension ModelRuntime {
    /// Loads the model if it is not loaded, then answers, in one turn on the model's queue, so
    /// that no other request can come between the two.
    fileprivate func read(_ installed: InstalledModel, _ request: GenerateRequest) throws(ModelError) -> GenerateReport {
        if loadedModelID != installed.entry.id {
            _ = try load(installed, imageEncoder: false, readingAdapter: true)
        }
        return try generate(request, onPiece: { _ in })
    }
}
