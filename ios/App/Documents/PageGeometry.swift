// T-MOB-03: where a rectangle on a PDF page lands when the page is displayed turned by its
// rotation, and how numbers are rounded for the page's JSON. Pure functions, so the tests can
// check them against PDFKit's own transform. Not reviewed or endorsed by the IRS.
import CoreGraphics
import Foundation

enum PageGeometry {
    /// The size of a page as displayed: a quarter turn swaps width and height. A rotation that is
    /// not 0, 90, 180 or 270 is treated as 0.
    static func displaySize(_ size: CGSize, rotation: Int) -> CGSize {
        switch rotation {
        case 90, 270: CGSize(width: size.height, height: size.width)
        default: size
        }
    }

    /// The transform from the coordinates of an unrotated page of `pageSize` (origin bottom left)
    /// to those of the page as displayed after turning it clockwise by `rotation` (origin bottom
    /// left):
    ///
    ///     0:   (x, y) -> (x, y)
    ///     90:  (x, y) -> (y, W - x)
    ///     180: (x, y) -> (W - x, H - y)
    ///     270: (x, y) -> (H - y, x)
    ///
    /// where W and H are the page's width and height. A rotation that is not 0, 90, 180 or 270
    /// is treated as 0.
    static func displayTransform(rotation: Int, pageSize: CGSize) -> CGAffineTransform {
        let width = pageSize.width
        let height = pageSize.height
        switch rotation {
        case 90: return CGAffineTransform(a: 0, b: -1, c: 1, d: 0, tx: 0, ty: width)
        case 180: return CGAffineTransform(a: -1, b: 0, c: 0, d: -1, tx: width, ty: height)
        case 270: return CGAffineTransform(a: 0, b: 1, c: -1, d: 0, tx: height, ty: 0)
        default: return .identity
        }
    }

    /// `rect`, given in the coordinates of an unrotated page of `pageSize`, in the coordinates of
    /// the page as displayed after turning it clockwise by `rotation`: the bounds of the four
    /// turned corners.
    static func displayRect(_ rect: CGRect, rotation: Int, pageSize: CGSize) -> CGRect {
        rect.applying(displayTransform(rotation: rotation, pageSize: pageSize))
    }

    /// A number to 2 decimals, for the page's JSON.
    static func rounded(_ value: Double) -> Double {
        (value * 100).rounded() / 100
    }
}
