using System;
using System.Collections.Generic;
using System.Windows.Input;
using Microsoft.UI.Xaml;
using Microsoft.UI.Xaml.Automation;
using Microsoft.UI.Xaml.Controls;
using Microsoft.UI.Xaml.Data;
using Microsoft.UI.Xaml.Input;
using Windows.System;
using WinUI.TableView;

namespace NYCTron.Desktop;

public sealed record Shortcut(VirtualKey Key, VirtualKeyModifiers Modifiers = VirtualKeyModifiers.Control);
public sealed record ActionItem(string Label, ICommand Command, Shortcut? Shortcut = null);
public sealed record MenuGroup(string Label, IReadOnlyList<ActionItem> Actions);
public sealed record Column(string Label, string Property);

public static class DesktopControls
{
    // Keep the host's existing NavigationView and its committed route.
    public static NavigationView DesktopShell(NavigationView navigation, UIElement content,
        NavigationViewPaneDisplayMode mode = NavigationViewPaneDisplayMode.Left)
    {
        if (mode is not (NavigationViewPaneDisplayMode.Left or
            NavigationViewPaneDisplayMode.LeftCompact or NavigationViewPaneDisplayMode.LeftMinimal))
            throw new ArgumentException("Choose a left pane mode.", nameof(mode));

        navigation.PaneDisplayMode = mode;
        navigation.IsPaneToggleButtonVisible = true;
        navigation.Content = content;
        return navigation;
    }

    public static CommandBar WindowToolbar(string name, IEnumerable<ActionItem> actions)
    {
        var bar = new CommandBar { DefaultLabelPosition = CommandBarDefaultLabelPosition.Right };
        AutomationProperties.SetName(bar, name);
        foreach (var action in actions)
        {
            var button = new AppBarButton { Label = action.Label, Command = action.Command };
            AutomationProperties.SetName(button, action.Label);
            bar.PrimaryCommands.Add(button);
        }
        return bar;
    }

    public static MenuBar MenuBar(IEnumerable<MenuGroup> groups)
    {
        var bar = new MenuBar();
        var used = new HashSet<Shortcut>();
        foreach (var group in groups)
        {
            var menu = new MenuBarItem { Title = group.Label };
            foreach (var action in group.Actions)
            {
                var item = CreateItem(action);
                if (action.Shortcut is { } shortcut)
                {
                    if (shortcut.Key == VirtualKey.None || !used.Add(shortcut))
                        throw new ArgumentException($"Invalid or duplicate shortcut for {action.Label}.");
                    item.KeyboardAccelerators.Add(new KeyboardAccelerator
                    {
                        Key = shortcut.Key,
                        Modifiers = shortcut.Modifiers
                    });
                }
                menu.Items.Add(item);
            }
            bar.Items.Add(menu);
        }
        return bar;
    }

    // The menu bar owns accelerators even when actions appear on multiple surfaces.
    public static MenuFlyout ContextMenu(IEnumerable<ActionItem> actions)
    {
        var menu = new MenuFlyout();
        foreach (var action in actions)
            menu.Items.Add(CreateItem(action));
        return menu;
    }

    private static MenuFlyoutItem CreateItem(ActionItem item) =>
        new() { Text = item.Label, Command = item.Command };

    public static TableView DataGrid(string name, object rows, IEnumerable<Column> columns)
    {
        var table = new TableView { AutoGenerateColumns = false, IsReadOnly = true };
        AutomationProperties.SetName(table, name);
        foreach (var column in columns)
        {
            table.Columns.Add(new TableViewTextColumn
            {
                Header = column.Label,
                Binding = new Binding { Path = new PropertyPath(column.Property), Mode = BindingMode.OneWay }
            });
        }
        table.ItemsSource = rows;
        return table;
    }
}
