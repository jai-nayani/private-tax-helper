// T-MOB-03: the gate. Every document of the synthetic set (tests/documents/dev, T-INT-07) is
// read, and each printed box is looked up in the words read at the place the manifest says it is.
// A PDF must be read exactly, edges within 1.5 points. A photo or a scan is read by Vision, so
// the gates are percentages: amounts 97% of all and 90% of each kind, names 85%. Codes and
// checkboxes on pictures are counted and reported, not gated. No word of any document may be a
// whole Social Security number. With WRITE_TEXT_REPORT=1 (corepack pnpm ios:text-report) it
// writes docs/reports/T-MOB-03-text.md. The documents are synthetic.
import CoreGraphics
import Foundation
import Testing
import UIKit
@testable import PrivateTaxHelper

@Suite("DocumentSetTests")
struct DocumentSetTests {
    private static let pictureKinds = ["scan", "photo", "folded-photo"]

    @Test @MainActor func readsTheWholeSetAgainstTheGroundTruth() async throws {
        let manifest = try DevSet.manifest()
        let pdfs = manifest.documents.filter { $0.kind == "pdf" }
        let pictures = manifest.documents.filter { $0.kind != "pdf" }
        #expect(pdfs.count == 24)
        #expect(pictures.count == 22)

        let reader = DocumentReader()
        var results: [RegionResult] = []
        var wholeSSNs: [String] = []

        for entry in pdfs {
            let data = try DevSet.data(entry.file)
            let document = await reader.read(name: entry.id, data: data)
            #expect(document.refusal == nil, "\(entry.id) was refused: \(document.refusal?.rawValue ?? "")")
            wholeSSNs += Self.wholeSSNs(in: document, named: entry.id)
            for form in entry.forms ?? [] {
                for (field, places) in form.regions.sorted(by: { $0.key < $1.key }) {
                    for place in places {
                        results.append(Self.readPDFRegion(field: field, place: place, entry: entry, document: document))
                    }
                }
            }
        }

        for entry in pictures {
            guard let sourceID = entry.source, let source = pdfs.first(where: { $0.id == sourceID }),
                  let sourcePage = entry.page, let corners = entry.corners, let width = entry.width
            else {
                Issue.record("\(entry.id): the manifest entry is missing its source, page, size or corners")
                continue
            }
            let data = try DevSet.data(entry.file)
            let document = await reader.read(name: entry.id, data: data)
            guard let page = document.pages.first?.text else {
                Issue.record("\(entry.id) was refused: \(document.refusal?.rawValue ?? "")")
                continue
            }
            #expect(page.unit == .px)
            #expect(Int(page.size.width) == width, "\(entry.id): read at \(page.size.width) pixels wide, the manifest says \(width)")
            wholeSSNs += Self.wholeSSNs(in: document, named: entry.id)
            let scale = Double(page.size.width) / Double(width)
            for form in source.forms ?? [] {
                for (field, places) in form.regions.sorted(by: { $0.key < $1.key }) {
                    for place in places where place.page == sourcePage {
                        results.append(Self.readPictureRegion(field: field, place: place, entry: entry, page: page, corners: corners, scale: scale))
                    }
                }
            }
        }

        // The PDFs: every printed box, exactly.
        let pdfResults = results.filter { $0.kind == "pdf" }
        #expect(pdfResults.count == 319)
        let pdfMisses = pdfResults.filter { !$0.matched }
        #expect(pdfMisses.isEmpty, "PDF boxes read wrong: \(Self.describe(pdfMisses))")

        // The pictures: amounts and names, as percentages (whole numbers, no floating point).
        let pictureResults = results.filter { $0.kind != "pdf" }
        let amounts = pictureResults.filter { $0.category == .amount }
        #expect(!amounts.isEmpty)
        #expect(amounts.filter(\.matched).count * 100 >= amounts.count * 97,
                "amounts read: \(amounts.filter(\.matched).count) of \(amounts.count), at least 97% needed")
        for kind in Self.pictureKinds {
            let ofKind = amounts.filter { $0.kind == kind }
            #expect(!ofKind.isEmpty, "no \(kind) amounts in the set")
            #expect(ofKind.filter(\.matched).count * 100 >= ofKind.count * 90,
                    "\(kind) amounts read: \(ofKind.filter(\.matched).count) of \(ofKind.count), at least 90% needed")
        }
        let names = pictureResults.filter { $0.category == .name }
        #expect(!names.isEmpty)
        #expect(names.filter(\.matched).count * 100 >= names.count * 85,
                "names read: \(names.filter(\.matched).count) of \(names.count), at least 85% needed")

        // Privacy: no document gave a whole SSN.
        #expect(wholeSSNs.isEmpty, "words shaped like a whole SSN: \(wholeSSNs)")

        if ProcessInfo.processInfo.environment["WRITE_TEXT_REPORT"] == "1" {
            try Self.writeReport(results)
        }
    }

    // MARK: Reading a region

    private static func readPDFRegion(field: String, place: ManifestPlace, entry: ManifestEntry, document: ReadDocument) -> RegionResult {
        let category = RegionCategory(key: field)
        guard place.page >= 1, place.page <= document.pages.count else {
            return RegionResult(document: entry.id, kind: "pdf", field: field, category: category, printed: place.text, read: "(no page \(place.page))", matched: false)
        }
        let page = document.pages[place.page - 1].text
        let found = Matching.read(page.words, inside: Matching.area(of: place.bbox))
        var matched = found.text == place.text
        if matched, page.source == .pdfText {
            matched = Matching.edgesAgree(found.union, with: place.bbox, tolerance: 1.5)
        }
        return RegionResult(document: entry.id, kind: "pdf", field: field, category: category, printed: place.text, read: found.text, matched: matched)
    }

    private static func readPictureRegion(field: String, place: ManifestPlace, entry: ManifestEntry, page: PageText, corners: [[Double]], scale: Double) -> RegionResult {
        let category = RegionCategory(key: field)
        guard let quadrilateral = Matching.quadrilateral(of: place.bbox, corners: corners, scale: scale, imageHeight: Double(page.size.height)) else {
            return RegionResult(document: entry.id, kind: entry.kind, field: field, category: category, printed: place.text, read: "(corners do not make a page)", matched: false)
        }
        let found = Matching.read(page.words, inside: quadrilateral)
        return RegionResult(document: entry.id, kind: entry.kind, field: field, category: category, printed: place.text, read: found.text, matched: found.text == place.text)
    }

    /// The words of a document that are a whole SSN (ddd-dd-dddd).
    private static func wholeSSNs(in document: ReadDocument, named name: String) -> [String] {
        document.pages.flatMap { page in
            page.text.words.filter { $0.text.range(of: "[0-9]{3}-[0-9]{2}-[0-9]{4}", options: .regularExpression) != nil }
                .map { _ in "\(name) page \(page.text.page)" }
        }
    }

    private static func describe(_ misses: [RegionResult]) -> String {
        misses.prefix(10).map { "\($0.document) \($0.field): printed \($0.printed), read \($0.read)" }.joined(separator: "; ")
            + (misses.count > 10 ? "; and \(misses.count - 10) more" : "")
    }

    // MARK: The report

    @MainActor
    private static func writeReport(_ results: [RegionResult]) throws {
        var lines = [
            "# T-MOB-03: text and positions on the synthetic document set",
            "",
            "Made by `corepack pnpm ios:text-report` on a Simulator running iOS \(UIDevice.current.systemVersion). "
                + "Each printed box of the 24 PDFs and 22 pictures in `tests/documents/dev` is looked up in the words read at its place.",
            "",
            "| Kind | Amounts | Names | Codes | Checkboxes |",
            "| --- | --- | --- | --- | --- |",
        ]
        for kind in ["pdf"] + pictureKinds {
            let cells = [RegionCategory.amount, .name, .code, .checkbox].map { category -> String in
                let tally = results.tally(kind: kind, category: category)
                return "\(tally.matched)/\(tally.total)"
            }
            lines.append("| \(kind) | " + cells.joined(separator: " | ") + " |")
        }
        lines += ["", "## Misses", ""]
        let misses = results.filter { !$0.matched }
        if misses.isEmpty {
            lines.append("None.")
        } else {
            lines += ["| Document | Field | Printed | Read |", "| --- | --- | --- | --- |"]
            for miss in misses {
                lines.append("| \(miss.document) | \(miss.field) | \(cell(miss.printed)) | \(cell(miss.read)) |")
            }
        }
        let url = DevSet.repository.appending(path: "docs/reports/T-MOB-03-text.md")
        try FileManager.default.createDirectory(at: url.deletingLastPathComponent(), withIntermediateDirectories: true)
        try (lines.joined(separator: "\n") + "\n").write(to: url, atomically: true, encoding: .utf8)
    }

    /// A table cell: a bar is escaped, and nothing read is said so.
    private static func cell(_ text: String) -> String {
        text.isEmpty ? "(nothing)" : text.replacingOccurrences(of: "|", with: "\\|")
    }
}
