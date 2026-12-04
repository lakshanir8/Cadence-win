// Avalonia spike: one window with a button and text, closes after 3 s and writes SMOKE-OK to the
// file given after --smoke. Only shows that Avalonia can open a window where it runs.
using Avalonia;
using Avalonia.Controls;
using Avalonia.Controls.ApplicationLifetimes;
using Avalonia.Threading;
using Avalonia.Themes.Fluent;

class App : Application
{
    public override void Initialize() { Styles.Add(new FluentTheme()); }
    public override void OnFrameworkInitializationCompleted()
    {
        if (ApplicationLifetime is IClassicDesktopStyleApplicationLifetime d)
        {
            var args = Environment.GetCommandLineArgs();
            var i = Array.IndexOf(args, "--smoke");
            var file = i >= 0 && i + 1 < args.Length ? args[i + 1] : null;
            var clicks = 0;
            var label = new TextBlock { Text = "Cadence Avalonia spike, clicks 0" };
            var btn = new Button { Content = "Done" };
            btn.Click += (_, _) => label.Text = $"Cadence Avalonia spike, clicks {++clicks}";
            var win = new Window { Title = "Cadence Avalonia spike", Width = 400, Height = 200,
                Content = new StackPanel { Margin = new Thickness(12), Spacing = 8, Children = { label, btn } } };
            d.MainWindow = win;
            if (file != null)
            {
                var t = new DispatcherTimer { Interval = TimeSpan.FromSeconds(3) };
                t.Tick += (_, _) => { File.WriteAllText(file, "SMOKE-OK avalonia\n"); t.Stop(); d.Shutdown(); };
                t.Start();
            }
        }
        base.OnFrameworkInitializationCompleted();
    }
}

static class Program
{
    [STAThread]
    public static int Main(string[] args) =>
        AppBuilder.Configure<App>().UsePlatformDetect().StartWithClassicDesktopLifetime(args);
}
