using System;
using Microsoft.UI.Dispatching;
using Microsoft.UI.Xaml;
using Microsoft.UI.Xaml.Controls;
using Microsoft.UI.Xaml.Input;
using Windows.Foundation;
using Windows.System;

namespace NYCTron.Desktop.Smoke;

public partial class App : Application
{
    private readonly WindowManager windows = new();

    public App() => InitializeComponent();

    protected override void OnLaunched(LaunchActivatedEventArgs args)
    {
        // The smoke closes its only window before the final check, so it exits explicitly.
        DispatcherShutdownMode = DispatcherShutdownMode.OnExplicitShutdown;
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

        // A host that vetoes the close keeps the window open and registered.
        var vetoes = 0;
        TypedEventHandler<object, WindowEventArgs> veto = (_, closing) =>
        {
            vetoes++;
            closing.Handled = true;
        };
        first.Closed += veto;
        windows.Close("docs");
        windows.CloseAll();
        Require(vetoes == 2, "Canceled close raised");
        var kept = windows.Show("docs", "Documents", () => throw new InvalidOperationException("Duplicate after canceled close."));
        Require(kept == first, "Canceled close kept registration");
        first.Closed -= veto;

        // An actual close unregisters the window once WinUI destroys it.
        windows.CloseAll();
        AwaitReplacement(first, 50);
    }

    private void AwaitReplacement(Window closed, int remaining)
    {
        closed.DispatcherQueue.TryEnqueue(DispatcherQueuePriority.Low, () =>
        {
            Window? replacement = null;
            try
            {
                replacement = windows.Show("docs", "Documents", () => new Grid());
            }
            catch (Exception) when (remaining > 0) { }
            if (replacement is null || replacement == closed)
            {
                Require(remaining > 0, "Closed window unregistered");
                AwaitReplacement(closed, remaining - 1);
                return;
            }
            windows.CloseAll();
            Exit();
        });
    }

    private static void Require(bool condition, string feature)
    {
        if (!condition) throw new InvalidOperationException(feature);
    }
}
