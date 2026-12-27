using System.Diagnostics;
using System.Drawing;
using System.Windows.Forms;
using Microsoft.Web.WebView2.Core;
using Microsoft.Web.WebView2.WinForms;

namespace PBAdmin;

public sealed class MainForm : Form
{
    private const string DefaultUrl = "https://pb-license-server.l41nzxgen1c3.workers.dev/admin";
    private static readonly Color Bg = Color.FromArgb(12, 13, 16);
    private static readonly Color BarBg = Color.FromArgb(17, 19, 24);
    private static readonly Color BarBorder = Color.FromArgb(36, 40, 50);
    private static readonly Color TextMain = Color.FromArgb(238, 241, 247);
    private static readonly Color TextMuted = Color.FromArgb(127, 138, 159);
    private static readonly Color Accent = Color.FromArgb(59, 130, 246);

    private readonly WebView2 _web = new();
    private readonly Button _btnBack = MakeButton("←", "ย้อนกลับ");
    private readonly Button _btnForward = MakeButton("→", "ไปข้างหน้า");
    private readonly Button _btnReload = MakeButton("↻", "โหลดใหม่ (F5)");
    private readonly Button _btnHome = MakeButton("⌂", "หน้าแดชบอร์ด");
    private readonly Label _lblStatus = new();
    private readonly string _homeUrl;

    public MainForm(string? url = null)
    {
        _homeUrl = string.IsNullOrWhiteSpace(url) ? (Environment.GetEnvironmentVariable("PB_ADMIN_URL") ?? DefaultUrl) : url!;
        Text = "PB License Admin";
        StartPosition = FormStartPosition.CenterScreen;
        Size = new Size(1440, 920);
        MinimumSize = new Size(980, 620);
        BackColor = Bg;
        ForeColor = TextMain;
        Font = new Font("Segoe UI", 9.5f);
        Icon = SystemIcons.Application;

        var bar = new Panel
        {
            Dock = DockStyle.Top,
            Height = 42,
            BackColor = BarBg,
            Padding = new Padding(8, 5, 10, 5)
        };
        bar.Paint += (_, e) =>
        {
            using var pen = new Pen(BarBorder);
            e.Graphics.DrawLine(pen, 0, bar.Height - 1, bar.Width, bar.Height - 1);
        };

        var flow = new FlowLayoutPanel
        {
            Dock = DockStyle.Fill,
            FlowDirection = FlowDirection.LeftToRight,
            WrapContents = false,
            BackColor = Color.Transparent,
            Margin = Padding.Empty,
            Padding = Padding.Empty
        };
        foreach (var b in new[] { _btnBack, _btnForward, _btnReload, _btnHome })
        {
            b.Margin = new Padding(0, 0, 5, 0);
            b.TabStop = false;
            flow.Controls.Add(b);
        }

        _lblStatus.AutoSize = true;
        _lblStatus.ForeColor = TextMuted;
        _lblStatus.BackColor = Color.Transparent;
        _lblStatus.Text = "PB License Admin";
        _lblStatus.Margin = new Padding(10, 8, 0, 0);
        flow.Controls.Add(_lblStatus);

        bar.Controls.Add(flow);
        Controls.Add(bar);

        _web.Dock = DockStyle.Fill;
        _web.DefaultBackgroundColor = Bg;
        Controls.Add(_web);
        _web.BringToFront();

        _btnBack.Click += (_, _) => { if (_web.CoreWebView2?.CanGoBack == true) _web.CoreWebView2.GoBack(); };
        _btnForward.Click += (_, _) => { if (_web.CoreWebView2?.CanGoForward == true) _web.CoreWebView2.GoForward(); };
        _btnReload.Click += (_, _) => { _web.CoreWebView2?.Reload(); };
        _btnHome.Click += (_, _) => { _web.CoreWebView2?.Navigate(_homeUrl); };

        KeyPreview = true;
        KeyDown += (_, e) =>
        {
            if (e.KeyCode == Keys.F5) { _web.CoreWebView2?.Reload(); e.Handled = true; }
            else if (e.KeyCode == Keys.F12) { _web.CoreWebView2?.OpenDevToolsWindow(); e.Handled = true; }
            else if (e.Control && e.KeyCode == Keys.L) { _web.CoreWebView2?.Navigate(_homeUrl); e.Handled = true; }
        };

        Shown += async (_, _) => await InitAsync();
    }

    private static Button MakeButton(string text, string tip)
    {
        var b = new Button
        {
            Text = text,
            Width = 34,
            Height = 30,
            FlatStyle = FlatStyle.Flat,
            BackColor = Color.FromArgb(26, 30, 39),
            ForeColor = TextMain,
            Font = new Font("Segoe UI Symbol", 11f, FontStyle.Bold),
            Cursor = Cursors.Hand,
            TabStop = false
        };
        b.FlatAppearance.BorderColor = BarBorder;
        b.FlatAppearance.BorderSize = 1;
        b.FlatAppearance.MouseOverBackColor = Color.FromArgb(34, 39, 52);
        b.FlatAppearance.MouseDownBackColor = Color.FromArgb(46, 54, 72);
        var tipHost = new ToolTip();
        tipHost.SetToolTip(b, tip);
        b.EnabledChanged += (_, _) => { b.ForeColor = b.Enabled ? TextMain : Color.FromArgb(80, 94, 118); };
        return b;
    }

    private async Task InitAsync()
    {
        try
        {
            string userData = Path.Combine(
                Environment.GetFolderPath(Environment.SpecialFolder.LocalApplicationData),
                "PBAdmin", "WebView2");
            Directory.CreateDirectory(userData);
            var opts = new CoreWebView2EnvironmentOptions("--enable-gpu-rasterization --enable-zero-copy");
            var env = await CoreWebView2Environment.CreateAsync(null, userData, opts);
            await _web.EnsureCoreWebView2Async(env);

            var core = _web.CoreWebView2;
            core.Settings.AreDevToolsEnabled = true;
            core.Settings.AreDefaultContextMenusEnabled = true;
            core.Settings.AreBrowserAcceleratorKeysEnabled = true;
            core.Settings.IsStatusBarEnabled = false;
            core.Settings.IsZoomControlEnabled = true;

            core.SourceChanged += (_, _) => UpdateNav();
            core.NavigationCompleted += (_, e) => UpdateNav(e.IsSuccess ? null : "โหลดหน้าไม่สำเร็จ");
            core.DocumentTitleChanged += (_, _) =>
            {
                string title = string.IsNullOrWhiteSpace(core.DocumentTitle) ? "PB License Admin" : core.DocumentTitle!;
                Text = title + " - PB License Admin";
            };
            core.NewWindowRequested += (_, e) =>
            {
                e.Handled = true;
                if (!string.IsNullOrWhiteSpace(e.Uri)) OpenExternal(e.Uri);
            };

            _web.Source = new Uri(_homeUrl);
        }
        catch (Exception ex)
        {
            MessageBox.Show(
                "เปิดหน้า Admin ไม่สำเร็จ: " + ex.Message +
                "\n\nต้องมี Microsoft Edge WebView2 Runtime และ .NET 8",
                "PB License Admin", MessageBoxButtons.OK, MessageBoxIcon.Error);
            Close();
        }
    }

    private void UpdateNav(string? error = null)
    {
        var core = _web.CoreWebView2;
        _btnBack.Enabled = core?.CanGoBack == true;
        _btnForward.Enabled = core?.CanGoForward == true;
        string url = core?.Source?.ToString() ?? _homeUrl;
        _lblStatus.Text = error ?? url;
        _lblStatus.ForeColor = error == null ? TextMuted : Color.FromArgb(251, 113, 133);
    }

    private static void OpenExternal(string uri)
    {
        try
        {
            Process.Start(new ProcessStartInfo(uri) { UseShellExecute = true });
        }
        catch
        {
        }
    }
}
