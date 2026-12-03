// The value a window or volume is opened with (`openWindow(id:value:)`). It
// names the session so the scene can report its lifecycle, and carries the
// panel size in meters so the content can size itself.
public struct TronSpatialPanelValue: Codable, Hashable, Sendable {
  public let sessionID: String
  public let panelID: String
  public let role: String
  public let widthMeters: Double
  public let heightMeters: Double

  public init(sessionID: String, panelID: String, role: String, widthMeters: Double, heightMeters: Double) {
    self.sessionID = sessionID
    self.panelID = panelID
    self.role = role
    self.widthMeters = widthMeters
    self.heightMeters = heightMeters
  }
}
