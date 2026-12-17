using System;
using System.Windows.Forms;

namespace PBAdmin;

internal static class Program
{
    [STAThread]
    private static void Main(string[] args)
    {
        ApplicationConfiguration.Initialize();
        string? url = null;
        for (int i = 0; i < args.Length; i++)
        {
            if (args[i] == "--url" && i + 1 < args.Length) url = args[i + 1];
            else if (args[i].StartsWith("http://", StringComparison.OrdinalIgnoreCase) ||
                     args[i].StartsWith("https://", StringComparison.OrdinalIgnoreCase)) url = args[i];
        }
        Application.Run(new MainForm(url));
    }
}
