using System;
using System.Diagnostics;
using System.Drawing;
using System.IO;
using System.Net;
using System.Reflection;
using System.Text;
using System.Threading;
using System.Windows.Forms;
using System.Web.Script.Serialization;

namespace TokenManagerController
{
    static class Program
    {
        [STAThread]
        static void Main()
        {
            Application.EnableVisualStyles();
            Application.SetCompatibleTextRenderingDefault(false);
            Application.Run(new ControllerForm());
        }
    }

    public sealed class ControllerForm : Form
    {
        private static readonly string ProjectRoot = FindProjectRoot();
        private static string FindProjectRoot()
        {
            DirectoryInfo directory = new DirectoryInfo(AppDomain.CurrentDomain.BaseDirectory);
            while (directory != null)
            {
                if (File.Exists(Path.Combine(directory.FullName, "apps", "service", "package.json"))) return directory.FullName;
                directory = directory.Parent;
            }
            throw new DirectoryNotFoundException("Place the controller inside the project directory.");
        }
        private const string DashboardUrl = "http://127.0.0.1:43120/";
        private readonly string serviceEntry = Path.Combine(ProjectRoot, "apps", "service", "dist", "fuwu_qidong.js");
        private readonly string serviceWorkDir = Path.Combine(ProjectRoot, "apps", "service");
        private readonly string tokenFile = Path.Combine(ProjectRoot, "data", "service-control.token");
        private readonly string pidFile = Path.Combine(ProjectRoot, "data", "service.pid");
        private readonly Label statusDot = new Label();
        private readonly Label statusTitle = new Label();
        private readonly Label statusDetail = new Label();
        private readonly Button startButton = new Button();
        private readonly Button stopButton = new Button();
        private readonly Button openButton = new Button();
        private readonly Button skillButton = new Button();
        private readonly Label feedback = new Label();
        private readonly System.Windows.Forms.Timer statusTimer = new System.Windows.Forms.Timer();
        private bool busy;

        public ControllerForm()
        {
            Text = "模型额度管家控制器";
            Size = new Size(540, 472);
            MinimumSize = new Size(540, 472);
            MaximumSize = new Size(540, 472);
            StartPosition = FormStartPosition.CenterScreen;
            FormBorderStyle = FormBorderStyle.FixedSingle;
            MaximizeBox = false;
            BackColor = Color.FromArgb(244, 245, 250);
            Font = new Font("Microsoft YaHei UI", 9F, FontStyle.Regular);
            BuildInterface();
            statusTimer.Interval = 1600;
            statusTimer.Tick += delegate { if (!busy) RefreshStatus(); };
            statusTimer.Start();
            Shown += delegate { RefreshStatus(); RunFilenameAction(); };
        }

        private void BuildInterface()
        {
            Panel header = new Panel();
            header.Dock = DockStyle.Top;
            header.Height = 104;
            header.BackColor = Color.FromArgb(40, 42, 72);
            Controls.Add(header);

            Label mark = new Label();
            mark.Text = "管";
            mark.TextAlign = ContentAlignment.MiddleCenter;
            mark.Font = new Font("Microsoft YaHei UI", 16F, FontStyle.Bold);
            mark.ForeColor = Color.White;
            mark.BackColor = Color.FromArgb(101, 88, 245);
            mark.Location = new Point(28, 25);
            mark.Size = new Size(52, 52);
            header.Controls.Add(mark);

            Label title = new Label();
            title.Text = "模型额度管家";
            title.Font = new Font("Microsoft YaHei UI", 17F, FontStyle.Bold);
            title.ForeColor = Color.White;
            title.Location = new Point(96, 24);
            title.Size = new Size(260, 32);
            header.Controls.Add(title);

            Label subtitle = new Label();
            subtitle.Text = "本机服务启动、停止与控制台入口";
            subtitle.ForeColor = Color.FromArgb(183, 186, 207);
            subtitle.Location = new Point(98, 59);
            subtitle.Size = new Size(300, 24);
            header.Controls.Add(subtitle);

            Panel card = new Panel();
            card.Location = new Point(26, 126);
            card.Size = new Size(470, 94);
            card.BackColor = Color.White;
            card.BorderStyle = BorderStyle.FixedSingle;
            Controls.Add(card);

            statusDot.Text = "●";
            statusDot.Font = new Font("Arial", 18F, FontStyle.Bold);
            statusDot.Location = new Point(22, 22);
            statusDot.Size = new Size(34, 34);
            card.Controls.Add(statusDot);

            statusTitle.Font = new Font("Microsoft YaHei UI", 11F, FontStyle.Bold);
            statusTitle.Location = new Point(65, 20);
            statusTitle.Size = new Size(330, 27);
            card.Controls.Add(statusTitle);

            statusDetail.ForeColor = Color.FromArgb(111, 115, 137);
            statusDetail.Location = new Point(66, 51);
            statusDetail.Size = new Size(370, 23);
            card.Controls.Add(statusDetail);

            ConfigureButton(startButton, "启动并打开", Color.FromArgb(101, 88, 245), Color.White, new Point(26, 242), new Size(224, 48));
            startButton.Click += delegate { StartService(); };
            Controls.Add(startButton);

            ConfigureButton(stopButton, "安全停止", Color.FromArgb(255, 235, 239), Color.FromArgb(177, 55, 75), new Point(272, 242), new Size(224, 48));
            stopButton.Click += delegate { StopService(); };
            Controls.Add(stopButton);

            ConfigureButton(openButton, "打开管理控制台", Color.White, Color.FromArgb(71, 68, 101), new Point(26, 304), new Size(470, 42));
            openButton.FlatAppearance.BorderColor = Color.FromArgb(221, 222, 233);
            openButton.FlatAppearance.BorderSize = 1;
            openButton.Click += delegate { OpenDashboard(); };
            Controls.Add(openButton);

            ConfigureButton(skillButton, "生成通用 SKILL 到桌面", Color.White, Color.FromArgb(91, 79, 220), new Point(26, 356), new Size(470, 42));
            skillButton.FlatAppearance.BorderColor = Color.FromArgb(201, 197, 246);
            skillButton.FlatAppearance.BorderSize = 1;
            skillButton.Click += delegate { GenerateSkill(); };
            Controls.Add(skillButton);

            feedback.Text = "服务仅监听 127.0.0.1，不对局域网开放。";
            feedback.ForeColor = Color.FromArgb(134, 138, 157);
            feedback.Location = new Point(27, 414);
            feedback.Size = new Size(468, 24);
            feedback.TextAlign = ContentAlignment.MiddleCenter;
            Controls.Add(feedback);
        }

        private static void ConfigureButton(Button button, string text, Color background, Color foreground, Point location, Size size)
        {
            button.Text = text;
            button.Location = location;
            button.Size = size;
            button.BackColor = background;
            button.ForeColor = foreground;
            button.FlatStyle = FlatStyle.Flat;
            button.FlatAppearance.BorderSize = 0;
            button.Cursor = Cursors.Hand;
            button.Font = new Font("Microsoft YaHei UI", 10F, FontStyle.Bold);
        }

        private string FindNode()
        {
            foreach (string directory in (Environment.GetEnvironmentVariable("PATH") ?? "").Split(Path.PathSeparator))
            {
                string candidate = Path.Combine(directory.Trim('"'), "node.exe");
                if (File.Exists(candidate)) return candidate;
            }
            return null;
        }

        private bool IsHealthy()
        {
            try
            {
                HttpWebRequest request = (HttpWebRequest)WebRequest.Create(DashboardUrl + "api/v1/health");
                request.Timeout = 800;
                request.ReadWriteTimeout = 800;
                request.Proxy = null;
                using (HttpWebResponse response = (HttpWebResponse)request.GetResponse()) return response.StatusCode == HttpStatusCode.OK;
            }
            catch { return false; }
        }

        private void RefreshStatus()
        {
            bool running = IsHealthy();
            statusDot.ForeColor = running ? Color.FromArgb(24, 168, 121) : Color.FromArgb(177, 181, 195);
            statusTitle.Text = running ? "服务运行正常" : "服务当前未运行";
            statusDetail.Text = running ? "本地地址 127.0.0.1:43120 · 可以打开控制台" : "点击“启动并打开”运行模型额度管家";
            startButton.Enabled = !running && !busy;
            stopButton.Enabled = running && !busy;
            openButton.Enabled = running && !busy;
            skillButton.Enabled = running && !busy;
        }

        private void SetBusy(bool value, string message)
        {
            busy = value;
            feedback.Text = message;
            startButton.Enabled = !value;
            stopButton.Enabled = !value;
            openButton.Enabled = !value;
            skillButton.Enabled = !value;
            Application.DoEvents();
        }

        private void StartService()
        {
            if (IsHealthy()) { feedback.Text = "服务已经运行，正在打开控制台。"; OpenDashboard(); return; }
            string node = FindNode();
            if (node == null || !File.Exists(serviceEntry)) { MessageBox.Show("未找到 Node 运行时或后台构建文件，请先完成项目构建。", "无法启动", MessageBoxButtons.OK, MessageBoxIcon.Error); return; }
            try
            {
                SetBusy(true, "正在启动本地服务…");
                ProcessStartInfo info = new ProcessStartInfo(node, "\"" + serviceEntry + "\"");
                info.WorkingDirectory = serviceWorkDir;
                info.UseShellExecute = false;
                info.CreateNoWindow = true;
                info.WindowStyle = ProcessWindowStyle.Hidden;
                Process process = Process.Start(info);
                Directory.CreateDirectory(Path.GetDirectoryName(pidFile));
                File.WriteAllText(pidFile, process.Id + "|" + process.StartTime.ToUniversalTime().Ticks);
                for (int index = 0; index < 32 && !IsHealthy(); index++) { Thread.Sleep(250); Application.DoEvents(); }
                if (!IsHealthy()) throw new Exception("服务启动超时，请查看项目 logs 目录。 ");
                feedback.Text = "启动成功，正在打开管理控制台。";
                OpenDashboard();
            }
            catch (Exception error) { MessageBox.Show(error.Message, "启动失败", MessageBoxButtons.OK, MessageBoxIcon.Error); feedback.Text = "启动失败，请检查运行环境。"; }
            finally { busy = false; RefreshStatus(); }
        }

        private bool RequestGracefulShutdown()
        {
            if (!File.Exists(tokenFile)) return false;
            try
            {
                HttpWebRequest request = (HttpWebRequest)WebRequest.Create(DashboardUrl + "api/v1/system/shutdown");
                request.Method = "POST";
                request.ContentType = "application/json";
                request.Timeout = 1800;
                request.Proxy = null;
                request.Headers["X-Token-Manager-Control"] = File.ReadAllText(tokenFile).Trim();
                byte[] body = System.Text.Encoding.UTF8.GetBytes("{}");
                request.ContentLength = body.Length;
                using (Stream stream = request.GetRequestStream()) stream.Write(body, 0, body.Length);
                using (HttpWebResponse response = (HttpWebResponse)request.GetResponse()) return response.StatusCode == HttpStatusCode.OK;
            }
            catch { return false; }
        }

        private bool KillVerifiedProcess()
        {
            if (!File.Exists(pidFile)) return false;
            try
            {
                string[] parts = File.ReadAllText(pidFile).Split('|');
                if (parts.Length != 2) return false;
                int pid = Int32.Parse(parts[0]);
                long ticks = Int64.Parse(parts[1]);
                Process process = Process.GetProcessById(pid);
                if (process.StartTime.ToUniversalTime().Ticks != ticks || !String.Equals(process.ProcessName, "node", StringComparison.OrdinalIgnoreCase)) return false;
                process.Kill();
                process.WaitForExit(2500);
                return true;
            }
            catch { return false; }
        }

        private void StopService()
        {
            if (!IsHealthy()) { feedback.Text = "服务已经停止。"; RefreshStatus(); return; }
            if (MessageBox.Show("将安全关闭后台和受管浏览器会话，是否继续？", "确认停止", MessageBoxButtons.YesNo, MessageBoxIcon.Question) != DialogResult.Yes) return;
            SetBusy(true, "正在安全停止服务…");
            bool requested = RequestGracefulShutdown();
            for (int index = 0; index < 24 && IsHealthy(); index++) { Thread.Sleep(250); Application.DoEvents(); }
            if (IsHealthy() && !requested) KillVerifiedProcess();
            try { if (File.Exists(pidFile)) File.Delete(pidFile); } catch { }
            busy = false;
            feedback.Text = IsHealthy() ? "未能确认服务进程，未执行不安全的强制结束。" : "服务已安全停止。";
            RefreshStatus();
        }

        private void OpenDashboard()
        {
            if (!IsHealthy()) { feedback.Text = "请先启动服务。"; return; }
            try { Process.Start(new ProcessStartInfo(DashboardUrl) { UseShellExecute = true }); }
            catch (Exception error) { MessageBox.Show(error.Message, "无法打开浏览器", MessageBoxButtons.OK, MessageBoxIcon.Error); }
        }

        private void GenerateSkill()
        {
            if (!IsHealthy()) { feedback.Text = "请先启动服务。"; return; }
            try
            {
                SetBusy(true, "正在生成通用 SKILL 包…");
                HttpWebRequest request = (HttpWebRequest)WebRequest.Create(DashboardUrl + "api/v1/skills/generate");
                request.Method = "POST";
                request.ContentType = "application/json";
                request.Timeout = 8000;
                request.Proxy = null;
                byte[] body = Encoding.UTF8.GetBytes("{\"target\":\"universal\"}");
                request.ContentLength = body.Length;
                using (Stream stream = request.GetRequestStream()) stream.Write(body, 0, body.Length);
                string json;
                using (HttpWebResponse response = (HttpWebResponse)request.GetResponse())
                using (StreamReader reader = new StreamReader(response.GetResponseStream(), Encoding.UTF8)) json = reader.ReadToEnd();
                JavaScriptSerializer serializer = new JavaScriptSerializer();
                var root = serializer.DeserializeObject(json) as System.Collections.Generic.Dictionary<string, object>;
                var result = root["result"] as System.Collections.Generic.Dictionary<string, object>;
                string downloadUrl = Convert.ToString(result["downloadUrl"]);
                string fileName = Convert.ToString(result["fileName"]);
                string desktop = Environment.GetFolderPath(Environment.SpecialFolder.DesktopDirectory);
                string destination = Path.Combine(desktop, fileName);
                using (WebClient client = new WebClient())
                {
                    client.Proxy = null;
                    client.DownloadFile(DashboardUrl.TrimEnd('/') + downloadUrl, destination);
                }
                feedback.Text = "SKILL 已生成到桌面：" + fileName;
                MessageBox.Show("已生成：\n" + destination, "SKILL 生成成功", MessageBoxButtons.OK, MessageBoxIcon.Information);
            }
            catch (Exception error)
            {
                feedback.Text = "SKILL 生成失败，请查看运行日志。";
                MessageBox.Show(error.Message, "SKILL 生成失败", MessageBoxButtons.OK, MessageBoxIcon.Error);
            }
            finally { busy = false; RefreshStatus(); }
        }

        private void RunFilenameAction()
        {
            string filename = Path.GetFileNameWithoutExtension(Assembly.GetExecutingAssembly().Location);
            if (filename.StartsWith("启动")) BeginInvoke(new Action(StartService));
            else if (filename.StartsWith("关闭")) BeginInvoke(new Action(StopService));
        }
    }
}
