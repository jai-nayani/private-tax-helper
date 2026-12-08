// T-MOB-05a (D-128): a page picture as the plain RGB bytes the image encoder takes. Held in memory
// only. Not reviewed or endorsed by the IRS.
import CoreGraphics

enum ModelImage {
    /// The picture as red, green, blue bytes, one row after another from the top, three bytes a
    /// pixel. Nil for an empty picture, or when no drawing context can be made.
    static func rgb(_ image: CGImage) -> (width: Int, height: Int, bytes: [UInt8])? {
        let width = image.width
        let height = image.height
        guard width > 0, height > 0, let space = CGColorSpace(name: CGColorSpace.sRGB) else { return nil }
        var rgba = [UInt8](repeating: 0, count: width * height * 4)
        let drawn = rgba.withUnsafeMutableBytes { buffer -> Bool in
            guard let context = CGContext(
                data: buffer.baseAddress, width: width, height: height, bitsPerComponent: 8,
                bytesPerRow: width * 4, space: space, bitmapInfo: CGImageAlphaInfo.noneSkipLast.rawValue
            ) else { return false }
            context.draw(image, in: CGRect(x: 0, y: 0, width: width, height: height))
            return true
        }
        guard drawn else { return nil }
        var bytes = [UInt8]()
        bytes.reserveCapacity(width * height * 3)
        var index = 0
        while index < rgba.count {
            bytes.append(rgba[index])
            bytes.append(rgba[index + 1])
            bytes.append(rgba[index + 2])
            index += 4
        }
        return (width, height, bytes)
    }
}
