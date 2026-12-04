import XCTest
@testable import Smoke
final class SmokeTests: XCTestCase {
    func testValue() { XCTAssertEqual(smokeValue(), 42) }
}
