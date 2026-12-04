// T-MOB-03: the documents the user has added are kept in memory with ids that are never reused,
// and a page's text is given only for a document that was read and a page that exists.
import CoreGraphics
import Foundation
import Testing
@testable import PrivateTaxHelper

@MainActor
struct DocumentStoreTests {
    private func document(_ name: String = "w2.pdf", pages: Int = 1) -> ReadDocument {
        ReadDocument(
            name: name,
            kind: .pdf,
            pages: (1 ... pages).map { number in
                ReadPage(
                    text: PageText(
                        page: number, size: CGSize(width: 612, height: 792), unit: .pt, source: .pdfText,
                        words: [Word(text: "page\(number)", box: CGRect(x: 10, y: 10, width: 40, height: 10), confidence: 1)]
                    ),
                    jpeg: nil
                )
            },
            pdf: Data("%PDF-".utf8),
            refusal: nil
        )
    }

    private func error<Value>(_ result: Result<Value, DocumentError>) -> DocumentError? {
        if case .failure(let error) = result { return error }
        return nil
    }

    @Test func givesEachDocumentTheNextIdAndNeverReusesOne() {
        let store = DocumentStore()
        #expect(store.add(document()) == "d1")
        #expect(store.add(document()) == "d2")
        #expect(store.add(document()) == "d3")
        #expect(store.ids == ["d1", "d2", "d3"])
        #expect(error(store.remove(id: "d2")) == nil)
        #expect(store.ids == ["d1", "d3"])
        #expect(store.add(document()) == "d4")
        #expect(store.ids == ["d1", "d3", "d4"])
    }

    @Test func answersForADocumentThatIsGone() {
        let store = DocumentStore()
        let id = store.add(document())
        #expect(error(store.remove(id: id)) == nil)
        #expect(error(store.text(id: id, page: 1)) == .notFound)
        #expect(error(store.remove(id: id)) == .notFound)
        #expect(error(store.text(id: "d99", page: 1)) == .notFound)
        #expect(store.summary(id) == nil)
        #expect(store.document(id) == nil)
    }

    @Test func givesOnlyPagesThatExist() throws {
        let store = DocumentStore()
        let id = store.add(document(pages: 2))
        #expect(error(store.text(id: id, page: 0)) == .pageNotFound)
        #expect(error(store.text(id: id, page: 3)) == .pageNotFound)
        #expect(error(store.text(id: id, page: -1)) == .pageNotFound)
        let second = try store.text(id: id, page: 2).get()
        #expect(second.page == 2)
        #expect(second.words.map(\.text) == ["page2"])
    }

    @Test func givesNoTextForARefusedDocument() {
        let store = DocumentStore()
        let id = store.add(.refused(name: "locked.pdf", kind: .pdf, because: .pdfLocked))
        #expect(error(store.text(id: id, page: 1)) == .refused)
        // The document is still listed, with its reason.
        #expect(store.ids == [id])
        let refused = store.summary(id)?["refused"] as? [String: String]
        #expect(refused == ["code": "PDF_LOCKED"])
    }

    @Test func namesScansInTheOrderTheyAreMade() {
        let store = DocumentStore()
        #expect(store.nextScanName() == "Scan 1")
        _ = store.add(document())
        #expect(store.nextScanName() == "Scan 2")
        #expect(store.nextScanName() == "Scan 3")
    }

    @Test func holdsTheDocumentsItWasGiven() throws {
        let store = DocumentStore()
        let id = store.add(document("w2-acme.pdf", pages: 3))
        let held = try #require(store.document(id))
        #expect(held.name == "w2-acme.pdf")
        #expect(held.pages.count == 3)
        #expect(held.pdf == Data("%PDF-".utf8))
    }
}
