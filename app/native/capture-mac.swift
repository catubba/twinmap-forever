import AppKit
import CoreMedia
import Darwin
import Foundation
import ScreenCaptureKit

private func fail(_ message: String) -> Never {
    warn(message)
    exit(1)
}

private func warn(_ message: String) {
    FileHandle.standardError.write(Data((message + "\n").utf8))
}

private struct Layout: Encodable {
    let width: Int
    let height: Int
    let scale: CGFloat
    let titleBar: CGFloat
    let topRows: Int
}

// What the stream shows: the whole window while the strip is looked for, then only a band along the edge it is on.
private enum Aim: Int32 {
    case all = 0, top, bottom, left, right

    init?(name: Substring) {
        switch name {
        case "all": self = .all
        case "top": self = .top
        case "bottom": self = .bottom
        case "left": self = .left
        case "right": self = .right
        default: return nil
        }
    }
}

private let headerBytes = 64
private let bandPoints: CGFloat = 16 // a band this thick, though one line of it is read: how thin a stream may be is written nowhere

// The mapping, all in pixels of the window, 4 bytes each: a header (the aim of the last frame; the rectangle of the last
// shot and when it was taken), the top search band, the bottom row, the left and the right column, the last shot.
// Separate opens of the lock file let flock protect it without either process waiting.
private final class Frames: NSObject, SCStreamOutput, SCStreamDelegate, @unchecked Sendable {
    let queue = DispatchQueue(label: "twinmap.capture.frames")
    private let lockFD: Int32
    private let memory: UnsafeMutableRawPointer
    private let layout: Layout
    private var announced = false
    // On the queue only.
    private var aim = Aim.all
    private var firstRow = 0
    private var shooting = false

    init(fd: Int32, lockFD: Int32, layout: Layout) {
        // The shot has room for the whole window: pages never written take no memory.
        let pixels = layout.width * (layout.topRows + 1 + layout.height) + 2 * layout.height
        let bytes = headerBytes + pixels * 4
        guard ftruncate(fd, off_t(bytes)) == 0,
            let mapped = mmap(nil, bytes, PROT_READ | PROT_WRITE, MAP_SHARED, fd, 0),
            mapped != MAP_FAILED else { fail("Could not allocate the shared capture frame (errno \(errno))") }
        self.memory = mapped
        self.layout = layout
        self.lockFD = lockFD
    }

    /// The part of the window an aim shows, in pixels. row: where the strip is, for the top.
    func area(_ aim: Aim, row: Int) -> CGRect {
        let width = layout.width, height = layout.height
        let thick = min(width, height, Int(bandPoints * layout.scale))
        switch aim {
        case .all: return CGRect(x: 0, y: 0, width: width, height: height)
        case .top: return CGRect(x: 0, y: min(row, height - thick), width: width, height: thick)
        case .bottom: return CGRect(x: 0, y: height - thick, width: width, height: thick)
        case .left: return CGRect(x: 0, y: 0, width: thick, height: height)
        case .right: return CGRect(x: width - thick, y: 0, width: thick, height: height)
        }
    }

    func turn(to aim: Aim, row: Int) {
        queue.async { [self] in
            self.aim = aim
            firstRow = Int(area(aim, row: row).minY)
        }
    }

    func stream(_ stream: SCStream, didStopWithError error: Error) {
        fail("ScreenCaptureKit stream stopped: \(error.localizedDescription)")
    }

    func stream(_ stream: SCStream, didOutputSampleBuffer sample: CMSampleBuffer, of type: SCStreamOutputType) {
        guard type == .screen,
            let attachments = CMSampleBufferGetSampleAttachmentsArray(sample, createIfNecessary: false) as? [[SCStreamFrameInfo: Any]],
            let status = attachments.first?[.status] as? Int,
            status == SCFrameStatus.complete.rawValue || status == SCFrameStatus.started.rawValue,
            let image = sample.imageBuffer else { return }
        // A frame made before the last change of aim still comes after it: its size tells. One of the whole window is always good.
        let width = CVPixelBufferGetWidth(image), height = CVPixelBufferGetHeight(image)
        let whole = width == layout.width && height == layout.height, band = area(aim, row: firstRow)
        guard whole || (aim != .all && width == Int(band.width) && height == Int(band.height)) else { return }
        guard publish(image, as: whole ? .all : aim), !announced else { return }
        announced = true
        // The pipe announces one layout, after pixels exist. It carries no image data.
        guard var message = try? JSONEncoder().encode(layout) else { fail("Could not encode the capture layout") }
        message.append(10)
        FileHandle.standardOutput.write(message)
    }

    /// Hands the pixels of an image to write, with the lock held. False when the reader holds it.
    private func locked(_ image: CVPixelBuffer, _ write: (_ source: UnsafeMutableRawPointer, _ stride: Int) -> Void) -> Bool {
        guard CVPixelBufferLockBaseAddress(image, .readOnly) == kCVReturnSuccess else { return false }
        defer { CVPixelBufferUnlockBaseAddress(image, .readOnly) }
        guard let source = CVPixelBufferGetBaseAddress(image), flock(lockFD, LOCK_EX | LOCK_NB) == 0 else { return false }
        write(source, CVPixelBufferGetBytesPerRow(image))
        flock(lockFD, LOCK_UN)
        return true
    }

    private func publish(_ image: CVPixelBuffer, as aim: Aim) -> Bool {
        let columns = CVPixelBufferGetWidth(image), rows = CVPixelBufferGetHeight(image), row = layout.width * 4
        let top = memory + headerBytes, bottom = top + layout.topRows * row
        let left = bottom + row, right = left + layout.height * 4
        return locked(image) { source, stride in
            if aim == .all || aim == .top {
                let first = aim == .top ? firstRow : 0
                for y in 0..<min(rows, layout.topRows - first) { memcpy(top + (first + y) * row, source + y * stride, row) }
            }
            if aim == .all || aim == .bottom { memcpy(bottom, source + (rows - 1) * stride, row) }
            if aim == .all || aim == .left {
                for y in 0..<rows { memcpy(left + y * 4, source + y * stride, 4) }
            }
            if aim == .all || aim == .right {
                for y in 0..<rows { memcpy(right + y * 4, source + y * stride + (columns - 1) * 4, 4) }
            }
            memory.storeBytes(of: aim.rawValue, as: Int32.self)
        }
    }

    /// One picture of a rectangle of the window, in pixels: the minimap, or the character's model. One at a time: the reader asks again.
    func shoot(x: Int, y: Int, width: Int, height: Int, take: @escaping (CGRect) async throws -> CMSampleBuffer) {
        guard x >= 0, y >= 0, width > 0, height > 0, x + width <= layout.width, y + height <= layout.height else { return }
        queue.async { [self] in
            if shooting { return }
            shooting = true
            Task {
                let image: CVPixelBuffer?
                do {
                    image = try await take(CGRect(x: x, y: y, width: width, height: height)).imageBuffer
                } catch {
                    warn("ScreenCaptureKit shot: \(error.localizedDescription)")
                    image = nil
                }
                keep(image, x: x, y: y, width: width, height: height)
            }
        }
    }

    // The sums in steps, each with its type: the compiler gives up on them in one piece.
    private func storeShot(_ image: CVPixelBuffer, x: Int, y: Int, width: Int, height: Int, at: Double) {
        let before: Int = layout.width * (layout.topRows + 1) + 2 * layout.height // pixels: the band, the bottom row, the columns
        let shot: UnsafeMutableRawPointer = memory + (headerBytes + before * 4)
        let row: Int = width * 4
        let place: [Int32] = [Int32(x), Int32(y), Int32(width), Int32(height)]
        _ = locked(image) { (source: UnsafeMutableRawPointer, stride: Int) in
            for line in 0..<height { memcpy(shot + line * row, source + line * stride, row) }
            for i in 0..<place.count { memory.storeBytes(of: place[i], toByteOffset: 4 + i * 4, as: Int32.self) }
            memory.storeBytes(of: at, toByteOffset: 24, as: Double.self)
        }
    }

    private func keep(_ image: CVPixelBuffer?, x: Int, y: Int, width: Int, height: Int) {
        let at = Date().timeIntervalSince1970 * 1000
        queue.async { [self] in
            shooting = false
            guard let image else { return }
            guard CVPixelBufferGetWidth(image) == width, CVPixelBufferGetHeight(image) == height else {
                warn("ScreenCaptureKit shot: another size than asked")
                return
            }
            storeShot(image, x: x, y: y, width: width, height: height, at: at)
        }
    }
}

// The stream of the strip, and what the reader asks of it, a line each on stdin:
// "aim <edge or all> <row of the strip>", "shot <x> <y> <width> <height>".
private final class Eye: @unchecked Sendable {
    let stream: SCStream
    private let filter: SCContentFilter
    private let frames: Frames
    private let origin: CGPoint // of the window on its display, in points
    private let layout: Layout

    init(filter: SCContentFilter, frames: Frames, origin: CGPoint, layout: Layout) throws {
        self.filter = filter
        self.frames = frames
        self.origin = origin
        self.layout = layout
        stream = SCStream(filter: filter, configuration: Eye.settings(frames.area(.all, row: 0), fps: 30, origin: origin, scale: layout.scale), delegate: frames)
        try stream.addStreamOutput(frames, type: .screen, sampleHandlerQueue: frames.queue)
    }

    /// What a stream or a shot takes: a rectangle of the window in pixels, at most so many times a second.
    private static func settings(_ area: CGRect, fps: Int32, origin: CGPoint, scale: CGFloat) -> SCStreamConfiguration {
        let config = SCStreamConfiguration()
        config.width = Int(area.width)
        config.height = Int(area.height)
        config.captureResolution = .best
        config.pixelFormat = kCVPixelFormatType_32BGRA
        config.colorSpaceName = CGColorSpace.sRGB
        config.ignoreShadowsSingleWindow = true
        config.ignoreGlobalClipSingleWindow = true
        // The display filter clips at the display edge unless told not to (default false):
        // a window that hangs off the screen or spans displays would lose strip pixels.
        config.ignoreGlobalClipDisplay = true
        config.shouldBeOpaque = true
        config.showsCursor = false
        config.scalesToFit = false
        // Display-local points, the same top-left origin as CGDisplayBounds and SCWindow.frame.
        config.sourceRect = CGRect(x: origin.x + area.minX / scale, y: origin.y + area.minY / scale,
                                   width: area.width / scale, height: area.height / scale)
        config.minimumFrameInterval = CMTime(value: 1, timescale: fps)
        config.queueDepth = 3
        return config
    }

    func hear(_ line: String) {
        let words = line.split(separator: " "), numbers = words.dropFirst().compactMap { Int($0) }
        if words.first == "aim", words.count == 3, let aim = Aim(name: words[1]), let row = numbers.last, row >= 0, row < layout.topRows {
            frames.turn(to: aim, row: row)
            // The addon shows a block 30 ms and its negative 30 ms, whatever the game's frame rate. The whole window is a lot
            // of pixels on a 4K screen: 30 times a second sees every block once. A band is few: 60 sees it three times.
            let config = Eye.settings(frames.area(aim, row: row), fps: aim == .all ? 30 : 60, origin: origin, scale: layout.scale)
            // Refused, the frames go on as they were, and their aim tells the reader so.
            stream.updateConfiguration(config) { error in
                if let error { warn("ScreenCaptureKit crop: \(error.localizedDescription)") }
            }
        } else if words.first == "shot", numbers.count == 4 {
            frames.shoot(x: numbers[0], y: numbers[1], width: numbers[2], height: numbers[3]) { [self] area in
                try await SCScreenshotManager.captureSampleBuffer(
                    contentFilter: filter, configuration: Eye.settings(area, fps: 60, origin: origin, scale: layout.scale))
            }
        }
    }
}

// Read from the start: EOF stops the helper even while ScreenCaptureKit is still starting, also when Electron crashes or is terminated.
private final class Ear: @unchecked Sendable {
    private let lock = NSLock()
    private var eye: Eye?

    func tell(_ eye: Eye) {
        lock.lock()
        self.eye = eye
        lock.unlock()
    }

    func listen() {
        DispatchQueue.global().async { [self] in
            while let line = readLine() {
                lock.lock()
                let eye = self.eye
                lock.unlock()
                eye?.hear(line)
            }
            exit(0)
        }
    }
}

@main
struct Capture {
    @MainActor
    static func main() async {
        let args = CommandLine.arguments
        guard args.count == 3, let id = CGWindowID(args[1]), let fd = Int32(args[2]) else {
            fail("Expected a window ID and a shared frame descriptor")
        }
        let ear = Ear()
        ear.listen()
        do {
            let content = try await SCShareableContent.excludingDesktopWindows(true, onScreenWindowsOnly: true)
            guard let window = content.windows.first(where: { $0.windowID == id }) else {
                fail("ScreenCaptureKit could not find window \(id)")
            }
            // A display filter that includes only the game window, cropped to the window's frame.
            // SCContentFilter(desktopIndependentWindow:) asserts inside SkyLight
            // (SLSGetDisplaysWithRect) for WoW in native fullscreen on macOS 27,
            // which killed the helper on every start; the display filter has no such path.
            let frame = window.frame
            guard frame.width > 0, frame.height > 0 else { fail("Window \(id) has an empty frame") }
            let onDisplays = content.displays.map { ($0, CGDisplayBounds($0.displayID).intersection(frame)) }
                .filter { !$0.1.isNull && $0.1.width > 0 && $0.1.height > 0 }
            guard let display = onDisplays.max(by: { $0.1.width * $0.1.height < $1.1.width * $1.1.height })?.0 else {
                fail("Window \(id) is not on any display")
            }
            let bounds = CGDisplayBounds(display.displayID)
            let filter = SCContentFilter(display: display, including: [window])
            let scale = CGFloat(filter.pointPixelScale)
            let width = Int((frame.width * scale).rounded())
            let height = Int((frame.height * scale).rounded())
            guard width > 0, height > 0 else { fail("ScreenCaptureKit returned an empty window") }
            let fullscreen = abs(frame.minX - bounds.minX) < 1 && abs(frame.minY - bounds.minY) < 1
                && abs(frame.width - bounds.width) < 1 && abs(frame.height - bounds.height) < 1
            let style: NSWindow.StyleMask = [.titled, .closable, .miniaturizable, .resizable]
            let standard = frame.height - NSWindow.contentRect(forFrameRect: frame, styleMask: style).height
            // The crop is the whole window frame, chrome included. Any strip found by Electron
            // refines this AppKit estimate when the game uses a custom window style.
            let titleBar = fullscreen ? 0 : max(0, standard)
            let topRows = min(height, max(Int((titleBar * scale).rounded()), Int(ceil(64 * scale))) + 1)
            let layout = Layout(width: width, height: height, scale: scale, titleBar: titleBar, topRows: topRows)
            let frames = Frames(fd: fd, lockFD: 3, layout: layout)
            let origin = CGPoint(x: frame.minX - bounds.minX, y: frame.minY - bounds.minY)
            let eye = try Eye(filter: filter, frames: frames, origin: origin, layout: layout)
            ear.tell(eye) // before the start: the first frame may come, and be answered, before it returns
            try await eye.stream.startCapture()
            // Keep the stream and its output alive while the parent holds the pipe open.
            while true {
                try await Task.sleep(for: .seconds(3600))
                withExtendedLifetime((eye, frames)) {}
            }
        } catch {
            let reason = error as NSError
            fail("ScreenCaptureKit: \(reason.domain) \(reason.code): \(reason.localizedDescription)")
        }
    }
}
