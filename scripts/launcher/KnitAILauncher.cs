// KnitAI-Studio.exe: bấm để chạy app từ mã nguồn trong thư mục dự án.
//   KnitAI-Studio.exe         -> khởi động máy chủ + giao diện ở nền (nếu chưa chạy) rồi mở trình duyệt
//   KnitAI-Studio.exe --stop  -> tắt app
//   KnitAI-Studio.exe --shortcuts -> tạo biểu tượng "KnitAI Studio" và "Tắt KnitAI Studio" ngoài Desktop
// Lần đầu (chưa cài thư viện / chưa build) mở cửa sổ PowerShell để thấy tiến trình cài.
using System;
using System.Diagnostics;
using System.IO;
using System.Net.NetworkInformation;
using System.Linq;
using System.Runtime.InteropServices;
using System.Text;
using System.Windows.Forms;

[ComImport, Guid("00021401-0000-0000-C000-000000000046")] class ShellLink { }

[ComImport, InterfaceType(ComInterfaceType.InterfaceIsIUnknown), Guid("000214F9-0000-0000-C000-000000000046")]
interface IShellLinkW
{
    void GetPath([Out, MarshalAs(UnmanagedType.LPWStr)] StringBuilder f, int c, IntPtr fd, int fl);
    void GetIDList(out IntPtr p); void SetIDList(IntPtr p);
    void GetDescription([Out, MarshalAs(UnmanagedType.LPWStr)] StringBuilder s, int c);
    void SetDescription([MarshalAs(UnmanagedType.LPWStr)] string s);
    void GetWorkingDirectory([Out, MarshalAs(UnmanagedType.LPWStr)] StringBuilder s, int c);
    void SetWorkingDirectory([MarshalAs(UnmanagedType.LPWStr)] string s);
    void GetArguments([Out, MarshalAs(UnmanagedType.LPWStr)] StringBuilder s, int c);
    void SetArguments([MarshalAs(UnmanagedType.LPWStr)] string s);
    void GetHotkey(out short h); void SetHotkey(short h);
    void GetShowCmd(out int c); void SetShowCmd(int c);
    void GetIconLocation([Out, MarshalAs(UnmanagedType.LPWStr)] StringBuilder s, int c, out int i);
    void SetIconLocation([MarshalAs(UnmanagedType.LPWStr)] string s, int i);
    void SetRelativePath([MarshalAs(UnmanagedType.LPWStr)] string s, int r);
    void Resolve(IntPtr h, int f);
    void SetPath([MarshalAs(UnmanagedType.LPWStr)] string s);
}

static class KnitAILauncher
{
    static void MakeShortcut(string lnkPath, string exe, string args, string desc)
    {
        var l = (IShellLinkW)new ShellLink();
        l.SetPath(exe); l.SetArguments(args); l.SetDescription(desc);
        l.SetWorkingDirectory(Path.GetDirectoryName(exe)); l.SetIconLocation(exe, 0);
        ((System.Runtime.InteropServices.ComTypes.IPersistFile)l).Save(lnkPath, true);
    }

    static bool Listening(int port)
    {
        return IPGlobalProperties.GetIPGlobalProperties().GetActiveTcpListeners().Any(e => e.Port == port);
    }

    static void RunPs(string script, bool visible)
    {
        var psi = new ProcessStartInfo("powershell.exe",
            "-NoProfile -ExecutionPolicy Bypass " + (visible ? "" : "-WindowStyle Hidden ") + "-File \"" + script + "\"");
        psi.UseShellExecute = false;
        psi.CreateNoWindow = !visible;
        if (visible) psi.UseShellExecute = true;
        Process.Start(psi);
    }

    [STAThread]
    static void Main(string[] args)
    {
        string root = AppDomain.CurrentDomain.BaseDirectory;
        string scripts = Path.Combine(root, "scripts");
        if (!File.Exists(Path.Combine(scripts, "start.ps1")))
        {
            MessageBox.Show("Không tìm thấy scripts\\start.ps1. Đặt KnitAI-Studio.exe trong thư mục dự án KnitAI Studio.",
                "KnitAI Studio", MessageBoxButtons.OK, MessageBoxIcon.Error);
            return;
        }
        if (args.Length > 0 && args[0] == "--shortcuts")
        {
            string exe = System.Reflection.Assembly.GetExecutingAssembly().Location;
            string desk = Environment.GetFolderPath(Environment.SpecialFolder.DesktopDirectory);
            MakeShortcut(Path.Combine(desk, "KnitAI Studio.lnk"), exe, "", "Mở KnitAI Studio");
            MakeShortcut(Path.Combine(desk, "Tắt KnitAI Studio.lnk"), exe, "--stop", "Tắt KnitAI Studio");
            return;
        }
        if (args.Length > 0 && args[0] == "--stop")
        {
            RunPs(Path.Combine(scripts, "stop.ps1"), false);
            return;
        }
        if (Listening(8000) && Listening(3000))
        {
            Process.Start("http://localhost:3000");
            return;
        }
        bool firstRun = !File.Exists(Path.Combine(root, "backend", ".venv", "Scripts", "python.exe"))
                     || !Directory.Exists(Path.Combine(root, "frontend", "node_modules"))
                     || !File.Exists(Path.Combine(root, "frontend", ".next", "BUILD_ID"));
        RunPs(Path.Combine(scripts, "start.ps1"), firstRun);
    }
}
