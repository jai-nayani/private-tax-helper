// T-MOB-03: test support for the synthetic document set in tests/documents/dev (T-INT-07). It
// decodes the manifest, which holds the ground truth (what each box prints and where, from the
// generator, not from this app), and says which words of a read page lie in a region. No tests
// here. The documents are synthetic.
import CoreGraphics
import Foundation
import Testing
@testable import PrivateTaxHelper

// MARK: The manifest

struct ManifestPlace: Decodable {
    /// Counts from 1.
    let page: Int
    /// [x, y, width, height] in PDF points, origin at the bottom left of the page.
    let bbox: [Double]
    let text: String
}

struct ManifestForm: Decodable {
    let form: String
    let regions: [String: [ManifestPlace]]
}

/// A source PDF (kind "pdf") or a picture of one of its pages (kind "scan", "photo" or "folded-photo").
struct ManifestEntry: Decodable {
    let id: String
    let kind: String
    /// Relative to tests/documents/dev.
    let file: String
    let forms: [ManifestForm]?
    /// A picture's source PDF, the page of it, its size in pixels, and where the page's corners
    /// are in it: top left, top right, bottom right, bottom left; pixels, origin at the top left.
    let source: String?
    let page: Int?
    let width: Int?
    let height: Int?
    let corners: [[Double]]?
}

struct Manifest: Decodable {
    let documents: [ManifestEntry]
}

enum DevSet {
    /// The repository: three folders above this file (ios/AppTests/DocumentMatching.swift).
    static let repository = URL(fileURLWithPath: #filePath)
        .deletingLastPathComponent().deletingLastPathComponent().deletingLastPathComponent()
    static let folder = repository.appending(path: "tests/documents/dev")

    static func manifest() throws -> Manifest {
        let url = folder.appending(path: "manifest.json")
        try #require(FileManager.default.fileExists(atPath: url.path(percentEncoded: false)), "no manifest at \(url.path(percentEncoded: false))")
        return try JSONDecoder().decode(Manifest.self, from: Data(contentsOf: url))
    }

    /// The bytes of a document of the set, by its manifest path ("pdf/w2-grid-01.pdf").
    static func data(_ file: String) throws -> Data {
        try Data(contentsOf: folder.appending(path: file))
    }
}

// MARK: Regions

enum RegionCategory: String, CaseIterable {
    case amount
    case name
    case code
    case checkbox

    /// The category of a region, from its key in the manifest ("box1Wages", "box12.0.code",
    /// "box13.retirementPlan", "employerName").
    init(key: String) {
        if key.hasPrefix("box13.") {
            self = .checkbox
        } else if key.hasSuffix(".code") {
            self = .code
        } else if key == "employerName" || key == "payerName" {
            self = .name
        } else {
            self = .amount
        }
    }
}

/// One printed box of one document, and whether the reader got it right.
struct RegionResult {
    let document: String
    /// "pdf", "scan", "photo" or "folded-photo".
    let kind: String
    let field: String
    let category: RegionCategory
    let printed: String
    let read: String
    let matched: Bool
}

enum Matching {
    /// The words whose centre is inside `area`, joined with single spaces in reading order, and
    /// the box around them (nil when there are none).
    static func read(_ words: [Word], inside area: some RegionShape) -> (text: String, union: CGRect?) {
        let inside = ReadingOrder.sorted(words.filter { area.contains(CGPoint(x: $0.box.midX, y: $0.box.midY)) })
        let union = inside.dropFirst().reduce(inside.first?.box) { $0?.union($1.box) }
        return (inside.map(\.text).joined(separator: " "), union)
    }

    /// A PDF region: [x, y, width, height] in points, widened by 1 point left and right and 2
    /// points above and below.
    static func area(of bbox: [Double]) -> CGRect {
        CGRect(x: bbox[0] - 1, y: bbox[1] - 2, width: bbox[2] + 2, height: bbox[3] + 4)
    }

    /// Whether the left and right edges of what was read are within `tolerance` points of the
    /// region's.
    static func edgesAgree(_ union: CGRect?, with bbox: [Double], tolerance: Double) -> Bool {
        guard let union else { return false }
        return abs(Double(union.minX) - bbox[0]) <= tolerance && abs(Double(union.maxX) - (bbox[0] + bbox[2])) <= tolerance
    }

    /// The four corners, in the picture's pixels with the origin at the bottom left, of a region
    /// of the page widened by 2 points on every side, when the page's corners are at `corners`
    /// (top left, top right, bottom right, bottom left; origin top left) in a picture
    /// `imageHeight` pixels high. `scale` multiplies the corners (read size over manifest size).
    static func quadrilateral(of bbox: [Double], corners: [[Double]], scale: Double, imageHeight: Double) -> Quadrilateral? {
        guard let map = Homography(corners: corners.map { $0.map { $0 * scale } }) else { return nil }
        let left = bbox[0] - 2
        let right = bbox[0] + bbox[2] + 2
        let bottom = bbox[1] - 2
        let top = bbox[1] + bbox[3] + 2
        let points = [(left, top), (right, top), (right, bottom), (left, bottom)].map { x, y -> CGPoint in
            // Page points (origin bottom left) to the unit square (origin top left), then to the picture.
            let mapped = map.point(u: x / 612, v: (792 - y) / 792)
            return CGPoint(x: mapped.x, y: imageHeight - mapped.y)
        }
        return Quadrilateral(points: points)
    }
}

/// Something a word's centre can be inside.
protocol RegionShape {
    func contains(_ point: CGPoint) -> Bool
}

extension CGRect: RegionShape {}

/// A convex four-sided shape.
struct Quadrilateral: RegionShape {
    let points: [CGPoint]

    func contains(_ point: CGPoint) -> Bool {
        var side = 0.0
        for index in points.indices {
            let a = points[index]
            let b = points[(index + 1) % points.count]
            let cross = Double((b.x - a.x) * (point.y - a.y) - (b.y - a.y) * (point.x - a.x))
            if cross == 0 { continue }
            if side == 0 {
                side = cross
            } else if (side > 0) != (cross > 0) {
                return false
            }
        }
        return true
    }
}

/// The map from the unit square to the four corners of a page in a picture (a projective map).
struct Homography {
    private let a, b, d, e, g, h, x0, y0: Double

    /// `corners`: top left, top right, bottom right, bottom left. Nil when they do not make a
    /// four-sided shape.
    init?(corners: [[Double]]) {
        guard corners.count == 4, corners.allSatisfy({ $0.count == 2 }) else { return nil }
        let (x0, y0) = (corners[0][0], corners[0][1])
        let (x1, y1) = (corners[1][0], corners[1][1])
        let (x2, y2) = (corners[2][0], corners[2][1])
        let (x3, y3) = (corners[3][0], corners[3][1])
        let dx1 = x1 - x2, dx2 = x3 - x2, dx3 = x0 - x1 + x2 - x3
        let dy1 = y1 - y2, dy2 = y3 - y2, dy3 = y0 - y1 + y2 - y3
        let den = dx1 * dy2 - dx2 * dy1
        guard den != 0 else { return nil }
        let g = (dx3 * dy2 - dx2 * dy3) / den
        let h = (dx1 * dy3 - dx3 * dy1) / den
        self.a = x1 - x0 + g * x1
        self.b = x3 - x0 + h * x3
        self.d = y1 - y0 + g * y1
        self.e = y3 - y0 + h * y3
        self.g = g
        self.h = h
        self.x0 = x0
        self.y0 = y0
    }

    func point(u: Double, v: Double) -> CGPoint {
        let w = g * u + h * v + 1
        return CGPoint(x: (a * u + b * v + x0) / w, y: (d * u + e * v + y0) / w)
    }
}

extension Array where Element == RegionResult {
    /// "matched/total" for the regions of a kind and a category.
    func tally(kind: String, category: RegionCategory) -> (matched: Int, total: Int) {
        let those = filter { $0.kind == kind && $0.category == category }
        return (those.filter(\.matched).count, those.count)
    }
}
