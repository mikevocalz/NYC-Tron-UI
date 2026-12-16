// The action every registered UIKeyCommand sends. UIKit delivers a key
// command's action to the first responder in the chain that implements it;
// declaring it on UIViewController means the root controller the commands are
// attached to always answers. The selector name differs from the Expo
// module's so both packages can link into one binary.
internal import UIKit

extension UIViewController {
  @objc
  func nyctronNitroHardwareKeyCommand(_ sender: UIKeyCommand) {
    HardwareKeyRouter.shared.handle(sender)
  }
}
