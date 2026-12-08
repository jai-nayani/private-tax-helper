// T-MOB-05a (D-128): a page picture as the plain RGB bytes the image encoder takes: the order of
// the pixels and the rows. Synthetic pictures only. Not reviewed or endorsed by the IRS.
import CoreGraphics
import Testing
@testable import PrivateTaxHelper

@Suite("ModelImageTests")
struct ModelImageTests {
    /// A picture of `width` x `height` pixels in which each `(x, y, red, green, blue)` square is
    /// one pixel of that colour. `y` counts from the bottom, as Core Graphics does.
    private static func picture(width: Int, height: Int, pixels: [(Int, Int, CGFloat, CGFloat, CGFloat)]) throws -> CGImage {
        let space = try #require(CGColorSpace(name: CGColorSpace.sRGB))
        let context = try #require(CGContext(
            data: nil, width: width, height: height, bitsPerComponent: 8, bytesPerRow: 0, space: space,
            bitmapInfo: CGImageAlphaInfo.premultipliedLast.rawValue
        ))
        for (x, y, red, green, blue) in pixels {
            context.setFillColor(red: red, green: green, blue: blue, alpha: 1)
            context.fill(CGRect(x: x, y: y, width: 1, height: 1))
        }
        return try #require(context.makeImage())
    }

    @Test func aRedPixelThenABlueOneGivesTheirBytesInThatOrder() throws {
        let image = try Self.picture(width: 2, height: 1, pixels: [(0, 0, 1, 0, 0), (1, 0, 0, 0, 1)])
        let rgb = try #require(ModelImage.rgb(image))
        #expect(rgb.width == 2)
        #expect(rgb.height == 1)
        #expect(rgb.bytes == [255, 0, 0, 0, 0, 255])
    }

    @Test func rowsComeFromTheTopOfThePicture() throws {
        // Core Graphics counts y from the bottom: y = 1 is the top row of a picture two high.
        let image = try Self.picture(width: 1, height: 2, pixels: [(0, 1, 1, 0, 0), (0, 0, 0, 0, 1)])
        let rgb = try #require(ModelImage.rgb(image))
        #expect(rgb.width == 1)
        #expect(rgb.height == 2)
        #expect(rgb.bytes == [255, 0, 0, 0, 0, 255], "the red top row first, then the blue bottom row")
    }

    @Test func holdsThreeBytesForEachPixel() throws {
        let image = try Self.picture(width: 5, height: 3, pixels: [(2, 1, 0, 1, 0)])
        let rgb = try #require(ModelImage.rgb(image))
        #expect(rgb.bytes.count == 5 * 3 * 3)
        // The green pixel is in row 1 from the top (the middle row), column 2.
        let index = (1 * 5 + 2) * 3
        #expect(Array(rgb.bytes[index ..< index + 3]) == [0, 255, 0])
    }
}
