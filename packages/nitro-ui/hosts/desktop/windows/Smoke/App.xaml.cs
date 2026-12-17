using System;
using Microsoft.UI.Xaml;
using Microsoft.UI.Xaml.Controls;
using Microsoft.UI.Xaml.Input;
using Windows.System;

namespace NYCTron.Desktop.Smoke;

public partial class App : Application
{
    private readonly WindowManager windows = new();

    public App() => InitializeComponent();

    protected override void OnLaunched(LaunchActivatedEventArgs args)
    {
        var command = new XamlUICommand { Label = "Open" };
        var action = new ActionItem("Open", command, new Shortcut(VirtualKey.O));
        var menu = DesktopControls.MenuBar([new("File", [action])]);
        var toolbar = DesktopControls.WindowToolbar("Commands", [action]);
        var context = DesktopControls.ContextMenu([action]);
        var grid = DesktopControls.DataGrid("Documents", new[] { command },
            [new("Name", "Label")]);
        grid.ContextFlyout = context;
        var navigation = new NavigationView();
        DesktopControls.DesktopShell(navigation, grid);
        Require(navigation.Content == grid && navigation.IsPaneToggleButtonVisible, "Navigation");
        Require(menu.Items[0].Items[0].KeyboardAccelerators[0].Key == VirtualKey.O, "Shortcut");
        Require(toolbar.PrimaryCommands.Count == 1 && context.Items.Count == 1, "Actions");
        Require(grid.Columns.Count == 1 && grid.IsReadOnly, "Table");
        try
        {
            DesktopControls.MenuBar([new("File", [action, action])]);
            throw new InvalidOperationException("Accepted duplicate shortcut.");
        }
        catch (ArgumentException) { }

        var first = windows.Show("docs", "Documents", () => navigation);
        var second = windows.Show("docs", "Documents", () => throw new InvalidOperationException("Duplicate root."));
        Require(first == second, "Window reuse");
        first.DispatcherQueue.TryEnqueue(() =>
        {
            windows.CloseAll();
            Exit();
        });
    }

    private static void Require(bool condition, string feature)
    {
        if (!condition) throw new InvalidOperationException(feature);
    }
}
