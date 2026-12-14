using System;
using System.IO;
using System.Diagnostics;
using System.Threading.Tasks;
using System.Windows.Forms;
using System.Net;
using Microsoft.Web.WebView2.WinForms;
using Microsoft.Web.WebView2.Core;
using System.Drawing;
using System.Runtime.InteropServices;
[assembly:System.Reflection.AssemblyProduct("NEXUS Commerce")]
[assembly:System.Reflection.AssemblyTitle("NEXUS Commerce")]
class Nexus:Form {
    const string Home="http://127.0.0.1:4387/";
    readonly string root=Path.GetFullPath(Path.Combine(AppDomain.CurrentDomain.BaseDirectory,@"..\.."));
    readonly WebView2 view=new WebView2();
    [DllImport("user32.dll")] static extern bool SetProcessDpiAwarenessContext(IntPtr mode);
    [STAThread] static void Main(){
        SetProcessDpiAwarenessContext(new IntPtr(-4));
        Application.EnableVisualStyles();
        Application.Run(new Nexus());
    }
    Nexus(){
        Text="NEXUS Commerce";
        Icon=Icon.ExtractAssociatedIcon(Application.ExecutablePath);
        StartPosition=FormStartPosition.CenterScreen;
        Size=new Size(1440,950);
        MinimumSize=new Size(440,570);
        WindowState=FormWindowState.Maximized;
        BackColor=Color.FromArgb(244,246,243);
        view.Dock=DockStyle.Fill;
        Controls.Add(view);
        Shown+=Open;
    }
    static bool Online(){
        try{
            var req=(HttpWebRequest)WebRequest.Create(Home+"status");
            req.Headers.Add("X-Nexus","local");
            req.Proxy=null;
            req.Timeout=2000;
            req.AllowAutoRedirect=false;
            using(var res=req.GetResponse())
            using(var reader=new StreamReader(res.GetResponseStream())){
                var body=reader.ReadToEnd();
                return body.Contains("\"instagram\":")&&body.Contains("\"revision\":")&&body.Contains("\"ready\":");
            }
        }catch(WebException){return false;}
    }
    async void Open(object sender,EventArgs e){
        try{
            if(!await Task.Run(()=>Online())){
                string node=Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.ProgramFiles),"nodejs","node.exe");
                Process.Start(new ProcessStartInfo(node,"engine.mjs"){WorkingDirectory=root,UseShellExecute=false,CreateNoWindow=true});
                for(int n=0;n<24;n++){
                    await Task.Delay(500);
                    if(await Task.Run(()=>Online()))break;
                    if(n==23)throw new Exception("O serviço local não respondeu na porta 4387.");
                }
            }
            var env=await CoreWebView2Environment.CreateAsync(null,Path.Combine(root,"work","desktop-profile"));
            await view.EnsureCoreWebView2Async(env);
            view.CoreWebView2.NavigationStarting+=(s,a)=>{
                Uri uri;
                a.Cancel=!Uri.TryCreate(a.Uri,UriKind.Absolute,out uri)||uri.GetLeftPart(UriPartial.Authority)+"/"!=Home;
            };
            view.CoreWebView2.NewWindowRequested+=(s,a)=>{
                a.Handled=true;
                Uri u;
                if(a.IsUserInitiated&&Uri.TryCreate(a.Uri,UriKind.Absolute,out u)&&u.Scheme=="https"&&u.UserInfo=="")
                    Process.Start(new ProcessStartInfo(u.AbsoluteUri){UseShellExecute=true});
            };
            view.CoreWebView2.Settings.IsStatusBarEnabled=false;
            view.CoreWebView2.Navigate(Home);
        } catch(Exception err){
            MessageBox.Show("Não foi possível iniciar o NEXUS Commerce.\n"+err.Message,"NEXUS Commerce");
            Close();
        }
    }
}
