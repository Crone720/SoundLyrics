using System;
using System.Collections.Generic;
using System.ComponentModel;
using System.Diagnostics;
using System.Drawing;
using System.Drawing.Drawing2D;
using System.IO;
using System.IO.Pipes;
using System.Net;
using System.Runtime.InteropServices;
using System.Security.AccessControl;
using System.Security.Principal;
using System.Text;
using System.Text.RegularExpressions;
using System.Threading;
using System.Web.Script.Serialization;
using System.Windows.Forms;
using Microsoft.Win32;

namespace SoundLyricsRpc {
  internal static class Program {
    private const int OpHandshake = 0;
    private const int OpFrame = 1;
    private const int OpClose = 2;

    private static readonly object PipeLock = new object();
    private static readonly object StdoutLock = new object();
    private static readonly JavaScriptSerializer Json = new JavaScriptSerializer { MaxJsonLength = 4 * 1024 * 1024 };

    private static NamedPipeClientStream _pipe;
    private static Thread _readThread;
    private static volatile bool _connected;
    private static volatile bool _handshaking;
    private static string _currentClientId = "";
    private static ManualResetEventSlim _readyEvent = new ManualResetEventSlim(false);
    private static string _lastConnectError = "";

    private const string HostName = "com.crone720.soundlyrics_rpc";
    private const string RpcVersion = "1.1.1";
    private const string ReleasesApiUrl = "https://api.github.com/repos/Crone720/SoundLyrics/releases/latest";

    [DllImport("user32.dll", CharSet = CharSet.Unicode)]
    private static extern int MessageBox(IntPtr hWnd, string text, string caption, uint type);

    private static string GetInstallDir() {
      return Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.ProgramFiles), "SoundLyrics");
    }

    private static bool IsRunningAsAdmin() {
      try {
        using (var id = WindowsIdentity.GetCurrent()) {
          var principal = new WindowsPrincipal(id);
          return principal.IsInRole(WindowsBuiltInRole.Administrator);
        }
      } catch {
        return false;
      }
    }

    private static void GrantFolderAccessToCurrentUser(string dirPath) {
      try {
        var user = WindowsIdentity.GetCurrent().User;
        if (user == null) return;
        var di = new DirectoryInfo(dirPath);
        DirectorySecurity sec = di.GetAccessControl();
        sec.AddAccessRule(new FileSystemAccessRule(
          user,
          FileSystemRights.FullControl,
          InheritanceFlags.ContainerInherit | InheritanceFlags.ObjectInherit,
          PropagationFlags.None,
          AccessControlType.Allow
        ));
        di.SetAccessControl(sec);
      } catch {
      }
    }

    private static int CompareVersions(string remoteVer, string localVer) {
      string cleanRemote = Regex.Replace((remoteVer ?? "").Trim(), @"^[vV]", "");
      string cleanLocal = Regex.Replace((localVer ?? "").Trim(), @"^[vV]", "");
      string[] a = cleanRemote.Split('.');
      string[] b = cleanLocal.Split('.');
      int len = Math.Max(a.Length, b.Length);
      for (int i = 0; i < len; i++) {
        int va = 0;
        int vb = 0;
        if (i < a.Length) int.TryParse(Regex.Match(a[i], @"\d+").Value, out va);
        if (i < b.Length) int.TryParse(Regex.Match(b[i], @"\d+").Value, out vb);
        if (va != vb) return va.CompareTo(vb);
      }
      return 0;
    }

    private static void CheckAndApplySilentUpdate(string currentExePath) {
      try {
        ServicePointManager.SecurityProtocol = (SecurityProtocolType)3072;
        string releaseJson;
        using (var wc = new WebClient()) {
          wc.Encoding = Encoding.UTF8;
          wc.Headers.Add("User-Agent", "SoundLyricsRPC/" + RpcVersion);
          wc.Headers.Add("Accept", "application/vnd.github+json");
          releaseJson = wc.DownloadString(ReleasesApiUrl);
        }
        var rel = Json.Deserialize<Dictionary<string, object>>(releaseJson);
        if (rel == null) return;

        string tagName = rel.ContainsKey("tag_name") ? Convert.ToString(rel["tag_name"]) : "";
        if (string.IsNullOrEmpty(tagName) || CompareVersions(tagName, RpcVersion) <= 0) return;

        string downloadUrl = "";
        if (rel.ContainsKey("assets")) {
          var assets = rel["assets"] as System.Collections.ArrayList;
          if (assets != null) {
            foreach (object obj in assets) {
              var asset = obj as Dictionary<string, object>;
              if (asset == null) continue;
              string name = asset.ContainsKey("name") ? Convert.ToString(asset["name"]) : "";
              if (string.Equals(name, "soundlyrics_rpc.exe", StringComparison.OrdinalIgnoreCase)) {
                downloadUrl = asset.ContainsKey("browser_download_url") ? Convert.ToString(asset["browser_download_url"]) : "";
                break;
              }
            }
          }
        }
        if (string.IsNullOrEmpty(downloadUrl)) return;

        string tempExe = Path.Combine(Path.GetTempPath(), "soundlyrics_rpc_update_" + Guid.NewGuid().ToString("N") + ".exe");
        using (var wc = new WebClient()) {
          wc.Headers.Add("User-Agent", "SoundLyricsRPC/" + RpcVersion);
          wc.DownloadFile(downloadUrl, tempExe);
        }

        byte[] head = File.ReadAllBytes(tempExe);
        if (head.Length < 4096 || head[0] != 0x4D || head[1] != 0x5A) {
          try { File.Delete(tempExe); } catch { }
          return;
        }

        string cmdArgs = "/c ping 127.0.0.1 -n 3 > nul & move /Y \"" + tempExe + "\" \"" + currentExePath + "\" & start \"\" \"" + currentExePath + "\" --startup";
        Process.Start(new ProcessStartInfo {
          FileName = "cmd.exe",
          Arguments = cmdArgs,
          UseShellExecute = false,
          CreateNoWindow = true,
          WindowStyle = ProcessWindowStyle.Hidden
        });
        Environment.Exit(0);
      } catch {
      }
    }

    private static void StartSilentAutoUpdater() {
      string currentExe = Process.GetCurrentProcess().MainModule.FileName;
      var t = new Thread(() => {
        try {
          Thread.Sleep(10000);
          while (true) {
            CheckAndApplySilentUpdate(currentExe);
            Thread.Sleep(TimeSpan.FromHours(6));
          }
        } catch {
        }
      });
      t.IsBackground = true;
      t.Start();
    }

    private static List<string> FindSoundLyricsExtensionIds() {
      var found = new HashSet<string>(StringComparer.OrdinalIgnoreCase);
      string localAppData = Environment.GetFolderPath(Environment.SpecialFolder.LocalApplicationData);
      string[] roots = new[] {
        Path.Combine(localAppData, "Google\\Chrome\\User Data"),
        Path.Combine(localAppData, "Microsoft\\Edge\\User Data"),
        Path.Combine(localAppData, "BraveSoftware\\Brave-Browser\\User Data")
      };

      foreach (string root in roots) {
        if (!Directory.Exists(root)) continue;
        string[] dirs;
        try { dirs = Directory.GetDirectories(root); } catch { continue; }
        foreach (string dir in dirs) {
          foreach (string fileName in new[] { "Preferences", "Secure Preferences" }) {
            string pf = Path.Combine(dir, fileName);
            if (!File.Exists(pf)) continue;
            try {
              string raw = File.ReadAllText(pf, Encoding.UTF8);
              if (raw.IndexOf("SoundLyrics", StringComparison.OrdinalIgnoreCase) < 0) continue;
              var dict = Json.Deserialize<Dictionary<string, object>>(raw);
              if (dict == null || !dict.ContainsKey("extensions")) continue;
              var exts = dict["extensions"] as Dictionary<string, object>;
              if (exts == null || !exts.ContainsKey("settings")) continue;
              var settings = exts["settings"] as Dictionary<string, object>;
              if (settings == null) continue;
              foreach (var kv in settings) {
                var item = kv.Value as Dictionary<string, object>;
                if (item == null) continue;
                string extPath = item.ContainsKey("path") ? Convert.ToString(item["path"]) : "";
                string extName = "";
                if (item.ContainsKey("manifest")) {
                  var man = item["manifest"] as Dictionary<string, object>;
                  if (man != null && man.ContainsKey("name")) extName = Convert.ToString(man["name"]);
                }
                if ((!string.IsNullOrEmpty(extName) && extName.IndexOf("SoundLyrics", StringComparison.OrdinalIgnoreCase) >= 0) ||
                    (!string.IsNullOrEmpty(extPath) && extPath.IndexOf("SoundLyrics", StringComparison.OrdinalIgnoreCase) >= 0)) {
                  found.Add(kv.Key);
                }
              }
            } catch {
            }
          }
        }
      }
      return new List<string>(found);
    }

    private static List<string> MergeAndWriteNativeManifest(string manifestPath, string targetExePath, List<string> discoveredIds) {
      var originsSet = new HashSet<string>(StringComparer.OrdinalIgnoreCase);
      var existingExtra = new Dictionary<string, object>();

      if (File.Exists(manifestPath)) {
        try {
          string oldRaw = File.ReadAllText(manifestPath, Encoding.UTF8);
          var oldDict = Json.Deserialize<Dictionary<string, object>>(oldRaw);
          if (oldDict != null) {
            foreach (var kv in oldDict) {
              existingExtra[kv.Key] = kv.Value;
            }
            if (oldDict.ContainsKey("allowed_origins")) {
              var oldOrigins = oldDict["allowed_origins"] as System.Collections.ArrayList;
              if (oldOrigins != null) {
                foreach (object o in oldOrigins) {
                  string s = Convert.ToString(o);
                  if (!string.IsNullOrEmpty(s)) originsSet.Add(s);
                }
              }
            }
          }
        } catch {
        }
      }

      foreach (string id in discoveredIds) {
        if (!string.IsNullOrEmpty(id)) {
          originsSet.Add("chrome-extension://" + id + "/");
        }
      }

      if (originsSet.Count == 0) {
        return new List<string>();
      }

      existingExtra["name"] = HostName;
      existingExtra["description"] = "SoundLyrics Discord Rich Presence Bridge";
      existingExtra["path"] = targetExePath;
      existingExtra["type"] = "stdio";
      existingExtra["allowed_origins"] = new List<string>(originsSet);

      string json = Json.Serialize(existingExtra);
      File.WriteAllText(manifestPath, json, new UTF8Encoding(false));
      return new List<string>(originsSet);
    }

    private static void StopOtherRpcProcesses() {
      int selfPid = Process.GetCurrentProcess().Id;
      try {
        foreach (Process p in Process.GetProcessesByName("soundlyrics_rpc")) {
          if (p.Id == selfPid) continue;
          try {
            p.Kill();
            p.WaitForExit(3000);
          } catch {
          }
        }
      } catch {
      }
    }

    private static void InstallSelfFromExe(string[] args) {
      try {
        string currentExe = Process.GetCurrentProcess().MainModule.FileName;
        string sourceExe = currentExe;
        string manualExtId = "";
        if (args != null) {
          for (int i = 0; i < args.Length - 1; i++) {
            if (args[i] == "--install-from" && !string.IsNullOrEmpty(args[i + 1]) && File.Exists(args[i + 1])) {
              sourceExe = args[i + 1];
            } else if (args[i] == "--ext-id" && !string.IsNullOrEmpty(args[i + 1])) {
              manualExtId = args[i + 1].Trim();
            }
          }
        }

        string installDir = GetInstallDir();
        string targetExe = Path.Combine(installDir, "soundlyrics_rpc.exe");
        string manifestPath = Path.Combine(installDir, HostName + ".json");

        if (!IsRunningAsAdmin()) {
          try {
            string elevArgs = "--install-from \"" + sourceExe + "\"";
            if (!string.IsNullOrEmpty(manualExtId)) {
              elevArgs += " --ext-id \"" + manualExtId + "\"";
            }
            Process.Start(new ProcessStartInfo {
              FileName = currentExe,
              Arguments = elevArgs,
              Verb = "runas",
              UseShellExecute = true
            });
            return;
          } catch (Win32Exception wex) {
            if (wex.NativeErrorCode == 1223) {
              MessageBox(
                IntPtr.Zero,
                "Для установки в C:\\Program Files\\SoundLyrics требуются права администратора.",
                "SoundLyrics Discord RPC",
                0x30
              );
              return;
            }
          }
        }

        Directory.CreateDirectory(installDir);
        GrantFolderAccessToCurrentUser(installDir);
        StopOtherRpcProcesses();
        Thread.Sleep(250);

        if (!string.Equals(Path.GetFullPath(sourceExe), Path.GetFullPath(targetExe), StringComparison.OrdinalIgnoreCase)) {
          for (int attempt = 0; attempt < 4; attempt++) {
            try {
              File.Copy(sourceExe, targetExe, true);
              break;
            } catch {
              if (attempt == 3) throw;
              Thread.Sleep(350);
            }
          }
        }

        using (RegistryKey runKey = Registry.CurrentUser.CreateSubKey("Software\\Microsoft\\Windows\\CurrentVersion\\Run")) {
          if (runKey != null) {
            runKey.SetValue("SoundLyricsRPC", "\"" + targetExe + "\" --startup");
          }
        }

        List<string> ids = FindSoundLyricsExtensionIds();
        if (!string.IsNullOrEmpty(manualExtId) && !ids.Contains(manualExtId)) {
          ids.Add(manualExtId);
        }
        List<string> mergedOrigins = MergeAndWriteNativeManifest(manifestPath, targetExe, ids);

        if (mergedOrigins.Count > 0) {
          string[] browserRegPaths = new[] {
            "Software\\Google\\Chrome\\NativeMessagingHosts\\" + HostName,
            "Software\\Microsoft\\Edge\\NativeMessagingHosts\\" + HostName,
            "Software\\BraveSoftware\\Brave-Browser\\NativeMessagingHosts\\" + HostName
          };
          foreach (string regPath in browserRegPaths) {
            using (RegistryKey hk = Registry.CurrentUser.CreateSubKey(regPath)) {
              if (hk != null) hk.SetValue("", manifestPath);
            }
          }
        }

        try {
          Process.Start(new ProcessStartInfo {
            FileName = targetExe,
            Arguments = "--startup",
            UseShellExecute = false,
            CreateNoWindow = true,
            WindowStyle = ProcessWindowStyle.Hidden
          });
        } catch {
        }

        bool isDevSourceFolder = File.Exists(Path.Combine(Path.GetDirectoryName(sourceExe) ?? "", "soundlyrics_rpc.cs"));
        if (!isDevSourceFolder && !string.Equals(Path.GetFullPath(sourceExe), Path.GetFullPath(targetExe), StringComparison.OrdinalIgnoreCase)) {
          try {
            Process.Start(new ProcessStartInfo {
              FileName = "cmd.exe",
              Arguments = "/c ping 127.0.0.1 -n 2 > nul & del /F /Q \"" + sourceExe + "\"",
              UseShellExecute = false,
              CreateNoWindow = true,
              WindowStyle = ProcessWindowStyle.Hidden
            });
          } catch {
          }
        }

        if (mergedOrigins.Count > 0) {
          MessageBox(
            IntPtr.Zero,
            "SoundLyrics Discord RPC установлен в:\n" + installDir + "\n\n" +
            "• Добавлен в автозагрузку Windows\n" +
            "• Включено тихое автообновление с GitHub\n" +
            "• Подключён к браузеру (" + mergedOrigins.Count + " origin)\n\n" +
            "Теперь перезагрузите вкладку SoundCloud.",
            "SoundLyrics Discord RPC",
            0x40
          );
        } else {
          MessageBox(
            IntPtr.Zero,
            "SoundLyrics Discord RPC перенесён в:\n" + installDir + "\n\n" +
            "Автозагрузка и автообновление включены, но расширение SoundLyrics пока не найдено в Chrome, Edge или Brave.\n" +
            "Установите расширение в браузер и запустите soundlyrics_rpc.exe ещё раз.",
            "SoundLyrics Discord RPC",
            0x30
          );
        }
      } catch (Exception ex) {
        MessageBox(IntPtr.Zero, "Ошибка установки: " + ex.Message, "SoundLyrics Discord RPC", 0x10);
      }
    }

    private const string TrayRegPath = "Software\\SoundLyrics\\DiscordRPC";
    private static volatile object _lastActivity = null;
    private static string _currentDiscordUser = "";

    [DllImport("user32.dll", CharSet = CharSet.Auto)]
    private static extern bool DestroyIcon(IntPtr handle);

    private static bool IsRpcPaused() {
      try {
        using (RegistryKey rk = Registry.CurrentUser.OpenSubKey(TrayRegPath, false)) {
          if (rk != null) {
            object val = rk.GetValue("RpcPaused", 0);
            return Convert.ToInt32(val) != 0;
          }
        }
      } catch {
      }
      return false;
    }

    private static void SetRpcPaused(bool paused) {
      try {
        using (RegistryKey rk = Registry.CurrentUser.CreateSubKey(TrayRegPath)) {
          if (rk != null) rk.SetValue("RpcPaused", paused ? 1 : 0, RegistryValueKind.DWord);
        }
      } catch {
      }
    }

    private static void UpdateTrayConnection(bool connected, string user) {
      try {
        using (RegistryKey rk = Registry.CurrentUser.CreateSubKey(TrayRegPath)) {
          if (rk != null) {
            rk.SetValue("RpcConnected", connected ? 1 : 0, RegistryValueKind.DWord);
            if (!connected) {
              rk.SetValue("RpcUser", "", RegistryValueKind.String);
              rk.SetValue("RpcDetails", "", RegistryValueKind.String);
              rk.SetValue("RpcState", "", RegistryValueKind.String);
            } else if (!string.IsNullOrEmpty(user)) {
              rk.SetValue("RpcUser", user, RegistryValueKind.String);
            }
          }
        }
      } catch {
      }
    }

    private static void UpdateTrayActivity(string details, string state) {
      try {
        using (RegistryKey rk = Registry.CurrentUser.CreateSubKey(TrayRegPath)) {
          if (rk != null) {
            rk.SetValue("RpcDetails", details ?? "", RegistryValueKind.String);
            rk.SetValue("RpcState", state ?? "", RegistryValueKind.String);
          }
        }
      } catch {
      }
    }

    private static void ReadTrayState(out bool connected, out string user, out string details, out string state, out bool paused) {
      connected = false;
      user = "";
      details = "";
      state = "";
      paused = false;
      try {
        using (RegistryKey rk = Registry.CurrentUser.OpenSubKey(TrayRegPath, false)) {
          if (rk != null) {
            connected = Convert.ToInt32(rk.GetValue("RpcConnected", 0)) != 0;
            user = Convert.ToString(rk.GetValue("RpcUser", "")) ?? "";
            details = Convert.ToString(rk.GetValue("RpcDetails", "")) ?? "";
            state = Convert.ToString(rk.GetValue("RpcState", "")) ?? "";
            paused = Convert.ToInt32(rk.GetValue("RpcPaused", 0)) != 0;
          }
        }
      } catch {
      }
    }

    private static Icon CreateTrayIcon() {
      using (var bmp = new Bitmap(32, 32))
      using (var g = Graphics.FromImage(bmp)) {
        g.SmoothingMode = SmoothingMode.AntiAlias;
        g.Clear(Color.Transparent);
        using (var bg = new SolidBrush(Color.FromArgb(255, 92, 69, 150)))
        using (var path = new GraphicsPath()) {
          int r = 8;
          path.AddArc(1, 1, r * 2, r * 2, 180, 90);
          path.AddArc(31 - r * 2, 1, r * 2, r * 2, 270, 90);
          path.AddArc(31 - r * 2, 31 - r * 2, r * 2, r * 2, 0, 90);
          path.AddArc(1, 31 - r * 2, r * 2, r * 2, 90, 90);
          path.CloseFigure();
          g.FillPath(bg, path);
        }
        using (var fg = new SolidBrush(Color.FromArgb(255, 237, 224, 255)))
        using (var pen = new Pen(Color.FromArgb(255, 237, 224, 255), 3.0f)) {
          pen.StartCap = LineCap.Round;
          pen.EndCap = LineCap.Round;
          g.FillEllipse(fg, 9, 18, 8, 7);
          g.DrawLine(pen, 16, 21, 16, 9);
          g.DrawLine(pen, 16, 9, 23, 12);
        }
        IntPtr hIcon = bmp.GetHicon();
        try {
          using (Icon tmp = Icon.FromHandle(hIcon)) {
            return (Icon)tmp.Clone();
          }
        } finally {
          DestroyIcon(hIcon);
        }
      }
    }

    private static string TruncateLabel(string s, int maxLen) {
      if (string.IsNullOrEmpty(s)) return "";
      return s.Length <= maxLen ? s : s.Substring(0, maxLen - 1) + "…";
    }

    private static void RunTrayApplication() {
      Application.EnableVisualStyles();
      Application.SetCompatibleTextRenderingDefault(false);

      var menu = new ContextMenuStrip();
      var itemDiscord = new ToolStripMenuItem("Discord: проверка...") { Enabled = false };
      var itemTrack = new ToolStripMenuItem("Ожидание SoundCloud...") { Enabled = false };
      var itemDisableRpc = new ToolStripMenuItem("Отключить RPC (скрыть статус)");
      var itemExit = new ToolStripMenuItem("Выход");

      menu.Items.Add(itemDiscord);
      menu.Items.Add(itemTrack);
      menu.Items.Add(new ToolStripSeparator());
      menu.Items.Add(itemDisableRpc);
      menu.Items.Add(new ToolStripSeparator());
      menu.Items.Add(itemExit);

      var notifyIcon = new NotifyIcon {
        Icon = CreateTrayIcon(),
        Text = "SoundLyrics Discord RPC",
        ContextMenuStrip = menu,
        Visible = true
      };

      Action refreshUi = () => {
        bool conn, paused;
        string user, det, st;
        ReadTrayState(out conn, out user, out det, out st, out paused);

        if (conn) {
          itemDiscord.Text = (string.IsNullOrEmpty(user)
            ? "● Discord: Подключено"
            : "● Discord: Подключено (" + TruncateLabel(user, 20) + ")").Replace("&", "&&");
        } else {
          itemDiscord.Text = "○ Discord: Не подключено";
        }

        if (!string.IsNullOrEmpty(det)) {
          string line = string.IsNullOrEmpty(st) ? det : det + " — " + st;
          itemTrack.Text = ("♪ " + TruncateLabel(line, 48)).Replace("&", "&&");
        } else {
          itemTrack.Text = "♪ Ничего не играет";
        }

        itemDisableRpc.Checked = paused;
        string tip = conn ? "SoundLyrics RPC: подключено" : "SoundLyrics RPC: не подключено";
        if (paused) tip += " (скрыто)";
        notifyIcon.Text = TruncateLabel(tip, 63);
      };

      menu.Opening += (s, e) => refreshUi();

      itemDisableRpc.Click += (s, e) => {
        bool nextPaused = !IsRpcPaused();
        SetRpcPaused(nextPaused);
        refreshUi();
      };

      itemExit.Click += (s, e) => {
        notifyIcon.Visible = false;
        notifyIcon.Dispose();
        StopOtherRpcProcesses();
        UpdateTrayConnection(false, "");
        Application.Exit();
      };

      var uiTimer = new System.Windows.Forms.Timer { Interval = 1500 };
      uiTimer.Tick += (s, e) => refreshUi();
      uiTimer.Start();

      refreshUi();
      Application.Run();
    }

    private static void StartPauseWatcher() {
      bool lastPaused = IsRpcPaused();
      var t = new Thread(() => {
        while (true) {
          Thread.Sleep(350);
          bool curPaused = IsRpcPaused();
          if (curPaused != lastPaused) {
            lastPaused = curPaused;
            if (_connected && _pipe != null && _pipe.IsConnected) {
              if (curPaused) {
                SendActivityRaw(null);
              } else if (_lastActivity != null) {
                SendActivityRaw(_lastActivity);
              }
            }
          }
        }
      });
      t.IsBackground = true;
      t.Start();
    }

    [STAThread]
    private static void Main(string[] args) {
      bool isStartup = false;
      bool forceInstall = false;
      bool isNativeHost = false;
      if (args != null) {
        foreach (string a in args) {
          if (a == "--startup") isStartup = true;
          else if (a == "--install" || a == "--install-from") forceInstall = true;
          else if (a != null && a.StartsWith("chrome-extension://", StringComparison.OrdinalIgnoreCase)) isNativeHost = true;
        }
      }
      if (isStartup) {
        bool createdNew;
        using (var m = new Mutex(true, "Local\\SoundLyricsRpcStartup", out createdNew)) {
          if (createdNew) {
            StartSilentAutoUpdater();
            RunTrayApplication();
          }
        }
        return;
      }
      if (forceInstall || !isNativeHost) {
        InstallSelfFromExe(args);
        return;
      }
      StartPauseWatcher();
      using (var stdin = Console.OpenStandardInput()) {
        var lenBuf = new byte[4];
        while (ReadExact(stdin, lenBuf, 0, 4)) {
          int len = BitConverter.ToInt32(lenBuf, 0);
          if (len <= 0 || len > 4 * 1024 * 1024) break;
          var msgBuf = new byte[len];
          if (!ReadExact(stdin, msgBuf, 0, len)) break;
          string raw = Encoding.UTF8.GetString(msgBuf);
          try {
            var dict = Json.Deserialize<Dictionary<string, object>>(raw);
            if (dict != null) HandleCommand(dict);
          } catch {
          }
        }
      }
      ClosePipe();
    }

    private static bool ReadExact(Stream s, byte[] buf, int offset, int count) {
      int total = 0;
      while (total < count) {
        int n = s.Read(buf, offset + total, count - total);
        if (n <= 0) return false;
        total += n;
      }
      return true;
    }

    private static void SendNative(object obj) {
      byte[] payload = Encoding.UTF8.GetBytes(Json.Serialize(obj));
      byte[] len = BitConverter.GetBytes(payload.Length);
      lock (StdoutLock) {
        using (var stdout = Console.OpenStandardOutput()) {
          stdout.Write(len, 0, 4);
          stdout.Write(payload, 0, payload.Length);
          stdout.Flush();
        }
      }
    }

    private static byte[] EncodeIpc(int op, object obj) {
      byte[] payload = Encoding.UTF8.GetBytes(Json.Serialize(obj));
      var packet = new byte[8 + payload.Length];
      Array.Copy(BitConverter.GetBytes(op), 0, packet, 0, 4);
      Array.Copy(BitConverter.GetBytes(payload.Length), 0, packet, 4, 4);
      Array.Copy(payload, 0, packet, 8, payload.Length);
      return packet;
    }

    private static void ClosePipe() {
      bool wasConnected;
      lock (PipeLock) {
        wasConnected = _connected;
        _connected = false;
        _handshaking = false;
        if (_pipe != null) {
          try { _pipe.Dispose(); } catch { }
          _pipe = null;
        }
      }
      if (wasConnected) {
        _currentDiscordUser = "";
        UpdateTrayConnection(false, "");
      }
    }

    private static void StartPipeReader(NamedPipeClientStream pipe) {
      _readThread = new Thread(() => {
        var hdr = new byte[8];
        try {
          while (pipe.IsConnected && ReadExact(pipe, hdr, 0, 8)) {
            int op = BitConverter.ToInt32(hdr, 0);
            int len = BitConverter.ToInt32(hdr, 4);
            if (len < 0 || len > 4 * 1024 * 1024) break;
            var bodyBuf = new byte[len];
            if (len > 0 && !ReadExact(pipe, bodyBuf, 0, len)) break;
            string body = Encoding.UTF8.GetString(bodyBuf);

            Dictionary<string, object> msg = null;
            try { msg = Json.Deserialize<Dictionary<string, object>>(body); } catch { }

            if (op == OpClose) {
              _lastConnectError = (msg != null && msg.ContainsKey("message")) ? Convert.ToString(msg["message"]) : "Discord закрыл соединение";
              ClosePipe();
              _readyEvent.Set();
              SendNative(new Dictionary<string, object> {
                { "type", "STATUS" },
                { "connected", false },
                { "error", _lastConnectError }
              });
              return;
            }

            if (msg != null && msg.ContainsKey("evt")) {
              string evt = Convert.ToString(msg["evt"]);
              if (evt == "READY") {
                _connected = true;
                _handshaking = false;
                _lastConnectError = "";
                string user = "";
                try {
                  var data = msg["data"] as Dictionary<string, object>;
                  var u = data != null ? data["user"] as Dictionary<string, object> : null;
                  if (u != null && u.ContainsKey("username")) user = Convert.ToString(u["username"]);
                } catch { }
                _currentDiscordUser = user ?? "";
                _readyEvent.Set();
                UpdateTrayConnection(true, _currentDiscordUser);
                SendNative(new Dictionary<string, object> {
                  { "type", "STATUS" },
                  { "connected", true },
                  { "user", user }
                });
              } else if (evt == "ERROR") {
                string errMsg = "Ошибка Discord RPC";
                try {
                  var data = msg["data"] as Dictionary<string, object>;
                  if (data != null && data.ContainsKey("message")) errMsg = Convert.ToString(data["message"]);
                } catch { }
                _lastConnectError = errMsg;
                ClosePipe();
                _readyEvent.Set();
                SendNative(new Dictionary<string, object> {
                  { "type", "STATUS" },
                  { "connected", false },
                  { "error", errMsg }
                });
                return;
              }
            }
          }
        } catch {
        }
        bool wasUp = _connected || _handshaking;
        ClosePipe();
        _readyEvent.Set();
        if (wasUp) {
          SendNative(new Dictionary<string, object> {
            { "type", "STATUS" },
            { "connected", false },
            { "error", "Соединение с Discord потеряно" }
          });
        }
      });
      _readThread.IsBackground = true;
      _readThread.Start();
    }

    private static bool ConnectDiscord(string clientId) {
      string cleanId = (clientId ?? "").Trim();
      if (!Regex.IsMatch(cleanId, @"^\d{15,22}$")) {
        ClosePipe();
        SendNative(new Dictionary<string, object> {
          { "type", "STATUS" },
          { "connected", false },
          { "error", "Укажите корректный Discord Client ID" }
        });
        return false;
      }

      if (_connected && _pipe != null && _pipe.IsConnected && _currentClientId == cleanId) {
        SendNative(new Dictionary<string, object> {
          { "type", "STATUS" },
          { "connected", true }
        });
        return true;
      }

      ClosePipe();
      _currentClientId = cleanId;
      _lastConnectError = "";

      for (int i = 0; i <= 9; i++) {
        NamedPipeClientStream candidate = null;
        try {
          candidate = new NamedPipeClientStream(".", "discord-ipc-" + i, PipeDirection.InOut, PipeOptions.Asynchronous);
          candidate.Connect(250);
          lock (PipeLock) {
            _pipe = candidate;
            _handshaking = true;
            _readyEvent.Reset();
          }
          StartPipeReader(candidate);
          byte[] hs = EncodeIpc(OpHandshake, new Dictionary<string, object> {
            { "v", 1 },
            { "client_id", cleanId }
          });
          candidate.Write(hs, 0, hs.Length);
          candidate.Flush();
          if (_readyEvent.Wait(3500) && _connected) {
            return true;
          }
          ClosePipe();
          if (!string.IsNullOrEmpty(_lastConnectError)) return false;
        } catch {
          if (candidate != null) {
            try { candidate.Dispose(); } catch { }
          }
        }
      }

      SendNative(new Dictionary<string, object> {
        { "type", "STATUS" },
        { "connected", false },
        { "error", "Discord не запущен или IPC недоступен" }
      });
      return false;
    }

    private static void SendActivityRaw(object activity) {
      lock (PipeLock) {
        if (!_connected || _pipe == null || !_pipe.IsConnected) {
          SendNative(new Dictionary<string, object> {
            { "type", "STATUS" },
            { "connected", false },
            { "error", "Нет подключения к Discord" }
          });
          return;
        }
        try {
          byte[] pkt = EncodeIpc(OpFrame, new Dictionary<string, object> {
            { "cmd", "SET_ACTIVITY" },
            { "args", new Dictionary<string, object> {
              { "pid", Process.GetCurrentProcess().Id },
              { "activity", activity }
            }},
            { "nonce", Guid.NewGuid().ToString() }
          });
          _pipe.Write(pkt, 0, pkt.Length);
          _pipe.Flush();
          UpdateTrayConnection(true, _currentDiscordUser);
        } catch {
          ClosePipe();
          SendNative(new Dictionary<string, object> {
            { "type", "STATUS" },
            { "connected", false },
            { "error", "Ошибка отправки в Discord" }
          });
        }
      }
    }

    private static void SendActivity(object activity) {
      if (activity != null) {
        _lastActivity = activity;
        var dict = activity as Dictionary<string, object>;
        if (dict != null) {
          string det = dict.ContainsKey("details") ? Convert.ToString(dict["details"]) : "";
          string st = dict.ContainsKey("state") ? Convert.ToString(dict["state"]) : "";
          UpdateTrayActivity(det, st);
        }
      } else {
        _lastActivity = null;
        UpdateTrayActivity("", "");
      }

      if (IsRpcPaused()) {
        SendActivityRaw(null);
        return;
      }
      SendActivityRaw(activity);
    }

    private static void HandleCommand(Dictionary<string, object> msg) {
      string type = msg.ContainsKey("type") ? Convert.ToString(msg["type"]) : "";
      string cid = msg.ContainsKey("clientId") ? Convert.ToString(msg["clientId"]) : _currentClientId;
      if (type == "CONNECT") {
        ConnectDiscord(cid);
      } else if (type == "SET_ACTIVITY") {
        if (!_connected) {
          if (!ConnectDiscord(cid)) return;
        }
        object act = msg.ContainsKey("activity") ? msg["activity"] : null;
        SendActivity(act);
      } else if (type == "CLEAR_ACTIVITY") {
        if (_connected) SendActivity(null);
      } else if (type == "DISCONNECT") {
        if (_connected) SendActivity(null);
        ClosePipe();
        SendNative(new Dictionary<string, object> {
          { "type", "STATUS" },
          { "connected", false }
        });
      } else if (type == "PING") {
        SendNative(new Dictionary<string, object> {
          { "type", "STATUS" },
          { "connected", _connected }
        });
      }
    }
  }
}
