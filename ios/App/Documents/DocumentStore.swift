// T-MOB-03: the documents the user has added, held in memory for as long as the app runs and
// nowhere else: nothing here is written to disk, so a document is gone when the app is closed
// (the landing page's promise). A document's id is "d1", "d2", ... in the order added, and an id
// is never used again, also after its document is removed. Not reviewed or endorsed by the IRS.
import Foundation

@MainActor
final class DocumentStore {
    private var documents: [String: ReadDocument] = [:]
    private var order: [String] = []
    private var documentsAdded = 0
    private var scansAdded = 0

    /// The ids of the documents held, in the order they were added.
    var ids: [String] { order }

    /// Keeps `document` and returns its id.
    func add(_ document: ReadDocument) -> String {
        documentsAdded += 1
        let id = "d\(documentsAdded)"
        documents[id] = document
        order.append(id)
        return id
    }

    func document(_ id: String) -> ReadDocument? {
        documents[id]
    }

    /// "Scan 1", "Scan 2", ... counting the scans of this run of the app.
    func nextScanName() -> String {
        scansAdded += 1
        return "Scan \(scansAdded)"
    }

    /// The page's summary of a document, or nil when there is no such document.
    func summary(_ id: String) -> [String: Any]? {
        documents[id].map { BridgeJSON.summary(id: id, document: $0) }
    }

    /// The words of one page (counting from 1) of a document that was read.
    func text(id: String, page: Int) -> Result<PageText, DocumentError> {
        self.page(id: id, page: page).map(\.page.text)
    }

    /// One page (counting from 1) of a document that was read, with the PDF's bytes for a PDF.
    func page(id: String, page: Int) -> Result<(page: ReadPage, pdf: Data?), DocumentError> {
        guard let document = documents[id] else { return .failure(.notFound) }
        guard document.refusal == nil else { return .failure(.refused) }
        guard page >= 1, page <= document.pages.count else { return .failure(.pageNotFound) }
        return .success((document.pages[page - 1], document.pdf))
    }

    func remove(id: String) -> Result<Void, DocumentError> {
        guard documents.removeValue(forKey: id) != nil else { return .failure(.notFound) }
        order.removeAll { $0 == id }
        return .success(())
    }
}
