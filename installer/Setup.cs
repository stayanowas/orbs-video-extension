using System;
using System.IO;
using System.Linq;
using System.Diagnostics;
using System.Reflection;
using System.Windows;
using System.Windows.Controls;
using System.Windows.Markup;
using System.Windows.Media.Imaging;

[assembly: AssemblyTitle("orbs video — Installation")]
[assembly: AssemblyProduct("orbs video")]
[assembly: AssemblyVersion("1.2.1.0")]
[assembly: AssemblyFileVersion("1.2.1.0")]

public static class Setup {
    static readonly string[] files = {"extension.js","icon-256.png","manifest.json"};
    const string chromeUrl = "chrome://extensions/";
    static byte[] Read(string name) {
        using (var stream = typeof(Setup).Assembly.GetManifestResourceStream(name))
        using (var memory = new MemoryStream()) {
            if(stream==null) throw new InvalidDataException(name);
            stream.CopyTo(memory);
            return memory.ToArray();
        }
    }
    static bool Regular(string path) {
        return (File.GetAttributes(path) & FileAttributes.ReparsePoint) == 0;
    }
    static bool Matches(string dir) {
        if(!Directory.Exists(dir) || !Regular(dir) || Directory.GetFileSystemEntries(dir).Length != files.Length) return false;
        foreach(var name in files) {
            var path = Path.Combine(dir,name);
            var expected = Read(name);
            if(!File.Exists(path) || !Regular(path) || new FileInfo(path).Length != expected.Length ||
               !File.ReadAllBytes(path).SequenceEqual(expected)) return false;
        }
        return true;
    }
    public static string Prepare(string root) {
        if(String.IsNullOrWhiteSpace(root) || !Path.IsPathRooted(root)) throw new IOException("Dossier local inaccessible.");
        Directory.CreateDirectory(root);
        for(int i=0;i<100;i++){
            string label = i==0 ? "OrbsVideo" : "OrbsVideo-1.2.1" + (i==1 ? "" : "-"+i);
            string dir = Path.Combine(root,label);
            if(Matches(dir)) return dir;
            if(Directory.Exists(dir) || File.Exists(dir)) continue;
            string temp = Path.Combine(root,"OrbsVideo.tmp-"+Guid.NewGuid().ToString("N"));
            Directory.CreateDirectory(temp);
            try {
                foreach(string name in files) {
                    using(var output = new FileStream(Path.Combine(temp,name),FileMode.CreateNew,FileAccess.Write,FileShare.None)) {
                        var bytes = Read(name);
                        output.Write(bytes,0,bytes.Length);
                    }
                }
                if(!Matches(temp)) throw new IOException("Vérification des fichiers impossible.");
                Directory.Move(temp,dir);
                return dir;
            } finally {
                if(Directory.Exists(temp) && Regular(temp)) {
                    foreach(var name in files) File.Delete(Path.Combine(temp,name));
                    Directory.Delete(temp,false);
                }
            }
        }
        throw new IOException("Emplacement indisponible.");
    }
    public static string FindChrome() {
        foreach(var env in new[]{"ProgramW6432","ProgramFiles","ProgramFiles(x86)","LocalAppData"}) {
            string root=Environment.GetEnvironmentVariable(env);
            if(String.IsNullOrWhiteSpace(root)||!Path.IsPathRooted(root)) continue;
            var candidate=Path.Combine(root,@"Google\Chrome\Application\chrome.exe");
            if(File.Exists(candidate)) return candidate;
        }
        return null;
    }
    static void Launch(string exe,string args) {
        Process.Start(new ProcessStartInfo(exe,args) {UseShellExecute=false,WorkingDirectory=Path.GetDirectoryName(exe)});
    }
    static void OpenChrome(TextBlock status) {
        var path = FindChrome();
        if(path!=null) {
            try { Launch(path,chromeUrl); return; } catch(Exception) {}
        }
        status.Text="Chrome introuvable. Ouvre chrome://extensions/ dans Google Chrome.";
    }
    static void Explore(string folder, TextBlock status) {
        try {
            var exe = Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.Windows),"explorer.exe");
            Launch(exe,"\""+folder+"\"");
        } catch(Exception) { status.Text="Explorateur indisponible. Copie le chemin du dossier ci-dessous."; }
    }
    public static Border View(string folder) {
        Border view;
        using(var stream=new MemoryStream(Read("view.xaml"))) view=(Border)XamlReader.Load(stream);
        var icon = new BitmapImage();
        using(var stream=new MemoryStream(Read("icon-256.png"))) {
            icon.BeginInit(); icon.CacheOption=BitmapCacheOption.OnLoad;
            icon.StreamSource=stream; icon.EndInit(); icon.Freeze();
        }
        ((Image)view.FindName("Logo")).Source=icon;
        var field=(TextBox)view.FindName("Folder");
        var status=(TextBlock)view.FindName("Status");
        field.Text=folder;
        ((Button)view.FindName("Copy")).Click+=delegate{
            try {
                Clipboard.SetText(folder);
                status.Text="Chemin copié. Colle-le dans le champ Dossier avec Ctrl + V.";
            } catch(Exception) {
                field.Focus();field.SelectAll();status.Text="Utilise Ctrl + C pour copier le chemin sélectionné.";
            }
        };
        ((Button)view.FindName("Explore")).Click+=delegate{Explore(folder,status);};
        ((Button)view.FindName("Chrome")).Click+=delegate{OpenChrome(status);};
        ((Button)view.FindName("Close")).Click+=delegate{Window.GetWindow(view).Close();};
        return view;
    }
    [STAThread]
    public static int Main() {
        try {
            var app=new Application();
            var folder=Prepare(Environment.GetFolderPath(Environment.SpecialFolder.LocalApplicationData));
            var view=View(folder);
            var window=new Window {
                Title="orbs video · Installation",Icon=((Image)view.FindName("Logo")).Source,
                WindowStartupLocation=WindowStartupLocation.CenterScreen,SizeToContent=SizeToContent.WidthAndHeight,
                ResizeMode=ResizeMode.CanMinimize,MaxHeight=SystemParameters.WorkArea.Height,
                Content=new ScrollViewer { Content=view,VerticalScrollBarVisibility=ScrollBarVisibility.Auto }
            };
            return app.Run(window);
        } catch(Exception e) {
            MessageBox.Show("Préparation impossible. "+e.GetBaseException().Message,"orbs video",MessageBoxButton.OK,MessageBoxImage.Error);
            return 1;
        }
    }
}
