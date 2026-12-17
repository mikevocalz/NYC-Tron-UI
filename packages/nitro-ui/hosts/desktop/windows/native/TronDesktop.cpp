// Compiled by nitro-ui-windows 0.0.10 from the application's windows/native directory.
// All XAML and runtime calls run on the host UI thread.
#include "NativeElement.hpp"
#include <NitroUIRenderer/HybridContainerView.hpp>
#include <NitroUIRuntimeWindows/JSRuntime.hpp>
#include <NitroWindows/AppHost.hpp>
#include "NativeWindow.hpp"
#include <NitroUIRenderer/HybridWindow.hpp>
#include <commctrl.h>
#include <shellapi.h>
#include <shobjidl.h>
#include <winrt/Windows.Storage.h>
#include <winrt/Windows.Storage.Pickers.h>
#include <map>
#include <string>
#pragma comment(lib,"comctl32.lib")
#pragma comment(lib,"shell32.lib")
#include <vector>

namespace {
namespace js = facebook::jsi;
namespace xaml = winrt::Microsoft::UI::Xaml;
namespace ui = xaml::Controls;
using Host = margelo::nitro::windows::AppHost;
using Container = margelo::nitro::renderer::HybridContainerView;

std::string field(js::Runtime& rt, const js::Object& obj, const char* key) {
  auto value = obj.getProperty(rt, key);
  return value.isString() ? value.asString(rt).utf8(rt) : std::string{};
}

struct Item {
  std::string id;
  winrt::hstring label;
  bool enabled;
};

std::vector<Item> readItems(js::Runtime& rt, const js::Object& props, const char* key) {
  std::vector<Item> result;
  auto value = props.getProperty(rt, key);
  if (value.isUndefined()) return result;
  auto array = value.asObject(rt).asArray(rt);
  for (size_t i = 0; i < array.size(rt); ++i) {
    auto item = array.getValueAtIndex(rt, i).asObject(rt);
    auto disabled = item.getProperty(rt, "disabled");
    result.push_back({field(rt, item, "id"), winrt::to_hstring(field(rt, item, "label")),
                      !(disabled.isBool() && disabled.getBool())});
  }
  return result;
}

// Keep JS functions out of XAML closures. A released surface has no entry in the TS map.
struct Target {
  std::string token;
  size_t generation;
  void send(const std::string& id, bool context = false) const {
    winrt::Microsoft::UI::Dispatching::DispatcherQueue::GetForCurrentThread().TryEnqueue([target = *this, id, context] {
      if (!Host::runtime() || Host::reloadCount() != target.generation) return;
      auto& rt = Host::runtime()->runtime();
      try {
        auto callback = rt.global().getPropertyAsFunction(rt, "__tronDispatch");
        callback.call(rt, js::String::createFromUtf8(rt, target.token),
                      js::String::createFromUtf8(rt, id), context);
      } catch (const std::exception& error) {
        OutputDebugStringA(error.what());
      }
    });
  }
};

ui::MenuFlyoutItem menuItem(const Item& item, Target target, bool context) {
  ui::MenuFlyoutItem button;
  button.Text(item.label);
  button.IsEnabled(item.enabled);
  button.Click([target, id = item.id, context](auto&&, auto&&) { target.send(id, context); });
  return button;
}

js::Value mount(js::Runtime& rt, const js::Value&, const js::Value* args, size_t count) {
  if (count != 2) throw js::JSError(rt, "Expected a container and desktop props");
  auto object = args[0].asObject(rt);
  auto view = std::dynamic_pointer_cast<Container>(object.getNativeState(rt));
  if (!view || !view->children().empty()) throw js::JSError(rt, "Expected an empty NitroUI container");
  auto props = args[1].asObject(rt);
  auto kind = field(rt, props, "kind");
  auto title = winrt::to_hstring(field(rt, props, "title"));
  Target target{field(rt, props, "token"), Host::reloadCount()};
  const auto items = readItems(rt, props, "items");
  const auto context = readItems(rt, props, "context");
  try {
    auto& native = view->native();
    // Use a Grid leaf like the renderer's text input. NitroPanel only arranges Nitro children.
    // Install it during the factory call, before the parent attaches the native element.
    if (native.element == native.panel) {
      if (native.element.Parent()) throw js::JSError(rt, "Desktop leaf created too late");
      native.surface = ui::Grid();
      native.element = native.surface;
    }
    ui::Control control{nullptr};
    if (kind == "list") {
      ui::ListView list;
      list.SelectionMode(ui::ListViewSelectionMode::Single);
      list.IsItemClickEnabled(true);
      auto selected = field(rt, props, "selectedId");
      int32_t committed = -1;
      for (const auto& item : items) {
        ui::ListViewItem row;
        row.Content(winrt::box_value(item.label));
        row.IsEnabled(item.enabled);
        if (item.id == selected) committed = static_cast<int32_t>(list.Items().Size());
        list.Items().Append(row);
      }
      list.SelectedIndex(committed);
      list.ItemClick([target, items, committed](auto&& sender, const ui::ItemClickEventArgs& args) {
        auto owner = sender.template as<ui::ListView>();
        uint32_t index = 0;
        if (owner.Items().IndexOf(args.ClickedItem(), index) && index < items.size() && items[index].enabled)
          target.send(items[index].id);
        owner.SelectedIndex(committed);
      });
      control = list;
    } else if (kind == "toolbar") {
      ui::CommandBar bar;
      bar.DefaultLabelPosition(ui::CommandBarDefaultLabelPosition::Right);
      bar.IsDynamicOverflowEnabled(true);
      for (const auto& item : items) {
        ui::AppBarButton button;
        button.Label(item.label);
        button.IsEnabled(item.enabled);
        button.Click([target, id = item.id](auto&&, auto&&) { target.send(id); });
        bar.PrimaryCommands().Append(button);
      }
      control = bar;
    } else if (kind == "menu") {
      ui::MenuBar menu;
      ui::MenuBarItem group;
      group.Title(title);
      for (const auto& item : items) group.Items().Append(menuItem(item, target, false));
      menu.Items().Append(group);
      control = menu;
    } else {
      throw js::JSError(rt, "Unknown desktop control");
    }
    if (!title.empty()) xaml::Automation::AutomationProperties::SetName(control, title);
    if (!context.empty()) {
      ui::MenuFlyout flyout;
      for (const auto& item : context) flyout.Items().Append(menuItem(item, target, true));
      control.ContextFlyout(flyout);
    }
    auto children = native.surface.Children();
    if (children.Size()) children.SetAt(0, control);
    else children.Append(control);
  } catch (const winrt::hresult_error& error) {
    throw js::JSError(rt, winrt::to_string(error.message()));
  }
  return js::Value::undefined();
}

using Controller = margelo::nitro::renderer::HybridViewController;
std::map<std::string, xaml::Window> windows;

winrt::fire_and_forget pick(HWND owner, Target target, bool save, winrt::hstring name) {
  namespace storage = winrt::Windows::Storage;
  try {
    storage::StorageFile file{nullptr};
    if (save) {
      storage::Pickers::FileSavePicker picker;
      winrt::check_hresult(picker.as<IInitializeWithWindow>()->Initialize(owner));
      if (name.empty()) name = L"Document.txt";
      auto dot = std::wstring_view(name).find_last_of(L'.');
      winrt::hstring extension = dot == std::wstring_view::npos ? winrt::hstring(L".txt") : winrt::hstring(std::wstring_view(name).substr(dot));
      picker.FileTypeChoices().Insert(L"Document", winrt::single_threaded_vector<winrt::hstring>({extension}));
      picker.SuggestedFileName(name);
      file = co_await picker.PickSaveFileAsync();
    } else {
      storage::Pickers::FileOpenPicker picker;
      winrt::check_hresult(picker.as<IInitializeWithWindow>()->Initialize(owner));
      picker.FileTypeFilter().Append(L"*");
      file = co_await picker.PickSingleFileAsync();
    }
    if (target.generation == Host::reloadCount() && Host::runtime())
      target.send(file ? winrt::to_string(file.Path()) : "");
  } catch (const winrt::hresult_error& error) {
    if (Host::runtime()) target.send(winrt::to_string(error.message()), true);
  }
}

constexpr UINT trayMessage = WM_APP + 0x451;
struct TrayData {
  NOTIFYICONDATAW icon{};
  Target target;
  std::vector<Item> items;
};
std::unique_ptr<TrayData> tray;
LRESULT CALLBACK trayProc(HWND hwnd, UINT message, WPARAM w, LPARAM l, UINT_PTR key, DWORD_PTR) {
  if (message == WM_NCDESTROY) {
    RemoveWindowSubclass(hwnd, trayProc, key);
    if (tray) Shell_NotifyIconW(NIM_DELETE, &tray->icon);
    tray.reset();
  }
  if (tray && message == trayMessage && w == tray->icon.uID) {
    if (l == WM_LBUTTONDBLCLK) {
      ShowWindow(hwnd, SW_RESTORE);
      SetForegroundWindow(hwnd);
    } else if (l == WM_RBUTTONUP || l == WM_LBUTTONUP) {
      HMENU popup = CreatePopupMenu();
      if (!popup) return 0;
      const auto snapshot = tray->items;
      const auto target = tray->target;
      for (size_t i=0; i<snapshot.size(); ++i)
        AppendMenuW(popup, MF_STRING | (snapshot[i].enabled ? MF_ENABLED : MF_GRAYED), i+1, snapshot[i].label.c_str());
      POINT point{};
      GetCursorPos(&point);
      SetForegroundWindow(hwnd);
      UINT chosen = TrackPopupMenu(popup, TPM_RETURNCMD | TPM_RIGHTBUTTON, point.x, point.y, 0, hwnd, nullptr);
      DestroyMenu(popup);
      PostMessageW(hwnd, WM_NULL, 0, 0);
      if (chosen && chosen<=snapshot.size()) target.send(snapshot[chosen-1].id);
    }
    return 0;
  }
  return DefSubclassProc(hwnd,message,w,l);
}

js::Value service(js::Runtime& rt, const js::Value&, const js::Value* args, size_t count) {
  if (count != 3 || !Host::rootWindow()) throw js::JSError(rt, "Desktop window unavailable");
  const auto op = args[0].asString(rt).utf8(rt);
  Target target{args[1].asString(rt).utf8(rt),Host::reloadCount()};
  auto props = args[2].asObject(rt);
  const auto hwnd = Host::rootWindow()->native().hwnd;
  try {
    if (op == "open" || op == "save") {
      pick(hwnd,target,op=="save",winrt::to_hstring(field(rt,props,"suggestedName")));
    } else if (op == "window") {
      auto obj = props.getPropertyAsObject(rt,"controller");
      auto controller = std::dynamic_pointer_cast<Controller>(obj.getNativeState(rt));
      if (!controller || windows.contains(target.token)) throw js::JSError(rt,"Invalid window root");
      xaml::Window window;
      window.Title(winrt::to_hstring(field(rt,props,"title")));
      auto root = controller->rootView()->native().element;
      auto sizeToken = root.SizeChanged([controller](auto&&,const xaml::SizeChangedEventArgs& event){
        controller->setSize(event.NewSize().Width,event.NewSize().Height);
      });
      window.Content(root);
      window.Closed([target,root,sizeToken](auto&&,auto&&){
        root.SizeChanged(sizeToken);
        windows.erase(target.token);
        if (Host::runtime()) target.send("closed");
      });
      window.Activate();
      windows.emplace(target.token,window);
    } else if (op=="focus" || op=="close") {
      auto it = windows.find(target.token);
      if (it!=windows.end()) {
        auto active = it->second;
        if (op=="close") active.Close(); else active.Activate();
      }
    } else if (op=="tray") {
      if (tray) throw js::JSError(rt,"Only one tray owner is supported");
      auto data = std::make_unique<TrayData>();
      data->target = target;
      data->items = readItems(rt,props,"items");
      auto& icon = data->icon;
      icon.cbSize=sizeof(icon);
      icon.hWnd=hwnd;
      icon.uID=1;
      icon.uFlags=NIF_ICON|NIF_TIP|NIF_MESSAGE;
      icon.hIcon=LoadIconW(nullptr,MAKEINTRESOURCEW(32512));
      icon.uCallbackMessage=trayMessage;
      wcsncpy_s(icon.szTip,winrt::to_hstring(field(rt,props,"title")).c_str(),_TRUNCATE);
      if (!SetWindowSubclass(hwnd,trayProc,1,0) || !Shell_NotifyIconW(NIM_ADD,&icon)) {
        RemoveWindowSubclass(hwnd,trayProc,1);
        throw js::JSError(rt,"Could not add notification icon");
      }
      tray=std::move(data);
    } else if (op=="removeTray" && tray && tray->target.token==target.token) {
      Shell_NotifyIconW(NIM_DELETE,&tray->icon);
      RemoveWindowSubclass(hwnd,trayProc,1);
      tray.reset();
    }
  } catch (const winrt::hresult_error& error) {
    throw js::JSError(rt,winrt::to_string(error.message()));
  }
  return js::Value::undefined();
}

void installBindings();

// AppHost runs its launch hooks only once. Its UI queue replaces the JS runtime
// after the previous window closes. Bind only after the replacement root exists.
void checkReplacement(size_t prior, int remaining) {
  auto root = Host::rootWindow();
  if (root && !root->native().closed && Host::runtime() && Host::reloadCount() > prior) {
    installBindings();
  } else if (remaining > 0) {
    Host::after(100, [prior, remaining] { checkReplacement(prior, remaining - 1); });
  }
}

void installBindings() {
    auto& rt = Host::runtime()->runtime();
    rt.global().setProperty(rt, "__tronMount", js::Function::createFromHostFunction(
      rt, js::PropNameID::forAscii(rt, "__tronMount"), 2, mount));
    rt.global().setProperty(rt, "__tronService", js::Function::createFromHostFunction(
      rt, js::PropNameID::forAscii(rt, "__tronService"), 3, service));
    Host::rootWindow()->native().window.Closed([](auto&&, auto&&) {
      auto generation = Host::reloadCount();
      Host::after(100, [generation] { checkReplacement(generation, 49); });
      auto open = std::move(windows);
      windows.clear();
      for (auto& entry : open) entry.second.Close();
    });
    auto ready = rt.global().getProperty(rt, "__tronReady");
    if (ready.isObject() && ready.asObject(rt).isFunction(rt)) ready.asObject(rt).asFunction(rt).call(rt);
}

[[maybe_unused]] const bool registered = [] {
  Host::onLaunched(installBindings);
  return true;
}();
}
