using System;
using System.Collections.Generic;
using System.Drawing;
using System.Linq;
using System.Threading.Tasks;
using Microsoft.UI.Xaml;
using Microsoft.Windows.Storage.Pickers;
using Forms = System.Windows.Forms;

namespace NYCTron.Desktop;

public static class FilePicker
{
    public static async Task<string?> OpenAsync(Window owner, params string[] extensions)
    {
        var picker = new FileOpenPicker(owner.AppWindow.Id);
        foreach (var extension in extensions)
            picker.FileTypeFilter.Add(extension);
        return (await picker.PickSingleFileAsync())?.Path;
    }

    public static async Task<string?> FolderAsync(Window owner) =>
        (await new FolderPicker(owner.AppWindow.Id).PickSingleFolderAsync())?.Path;

    public static async Task<string?> SaveAsync(Window owner, string suggestedName,
        string description, params string[] extensions)
    {
        if (extensions.Length == 0)
            throw new ArgumentException("Supply at least one file extension.", nameof(extensions));
        var picker = new FileSavePicker(owner.AppWindow.Id) { SuggestedFileName = suggestedName };
        picker.FileTypeChoices.Add(description, extensions.ToList());
        return (await picker.PickSaveFileAsync())?.Path;
    }
}

// Window.Closed is cancelable: a later handler can set Handled and keep the window open.
// Keep each entry until its AppWindow is destroyed so Show, Close and CloseAll still find it.
public sealed class WindowManager
{
    private readonly Dictionary<string, Window> open = new(StringComparer.Ordinal);

    public Window Show(string id, string title, Func<UIElement> createContent)
    {
        ArgumentException.ThrowIfNullOrWhiteSpace(id);
        if (!open.TryGetValue(id, out var window))
        {
            var content = createContent();
            window = new Window { Title = title, Content = content };
            open.Add(id, window);
            var registered = window;
            window.AppWindow.Destroying += (_, _) =>
            {
                if (open.TryGetValue(id, out var current) && ReferenceEquals(current, registered))
                    open.Remove(id);
            };
        }
        window.Activate();
        return window;
    }

    public void Close(string id)
    {
        if (open.TryGetValue(id, out var window))
            window.Close();
    }

    public void CloseAll()
    {
        foreach (var window in open.Values.ToArray())
            window.Close();
    }
}

public sealed class SystemTray : IDisposable
{
    private readonly Forms.NotifyIcon tray = new();
    private readonly Forms.ContextMenuStrip menu = new();
    private bool disposed;

    public SystemTray(Icon icon, string label, Action activate, IEnumerable<ActionItem> actions)
    {
        try
        {
            foreach (var action in actions)
            {
                var item = new Forms.ToolStripMenuItem(action.Label);
                item.Click += (_, _) =>
                {
                    if (action.Command.CanExecute(null))
                        action.Command.Execute(null);
                };
                menu.Opening += (_, _) => item.Enabled = action.Command.CanExecute(null);
                menu.Items.Add(item);
            }
            tray.Text = label;
            tray.Icon = icon;
            tray.ContextMenuStrip = menu;
            tray.DoubleClick += (_, _) => activate();
            tray.Visible = true;
        }
        catch
        {
            Dispose();
            throw;
        }
    }

    public void Dispose()
    {
        if (disposed) return;
        disposed = true;
        tray.Visible = false;
        tray.Dispose();
        menu.Dispose();
    }
}
