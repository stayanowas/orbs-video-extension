using System;
using System.IO;
using System.Linq;
using System.Windows;
using System.Windows.Controls;
using System.Windows.Media;
using System.Windows.Media.Imaging;

class Tests {
    static void Check(bool success, string label) {
        if (!success) throw new Exception(label);
        Console.WriteLine("OK  " + label);
    }

    [STAThread]
    static int Main(string[] args) {
        try {
            string root = Path.Combine(args[0], "Test avec espace et accent é");
            string folder = Setup.Prepare(root);
            string[] names = { "manifest.json", "extension.js", "icon-256.png" };
            Check(Directory.GetFileSystemEntries(folder).Length == names.Length, "Trois fichiers extraits");
            foreach (string name in names) {
                byte[] embedded = File.ReadAllBytes(Path.Combine(folder, name));
                byte[] original = File.ReadAllBytes(Path.Combine(args[1], name));
                Check(embedded.SequenceEqual(original), name);
            }

            Check(Setup.Prepare(root) == folder, "Réutilisation du dossier identique");
            string manifest = Path.Combine(folder, "manifest.json");
            File.WriteAllText(manifest, "contenu à conserver");
            string alternative = Setup.Prepare(root);
            Check(alternative != folder && Setup.Prepare(root) == alternative &&
                  File.ReadAllText(manifest) == "contenu à conserver",
                  "Préservation des fichiers existants");

            var view = Setup.View(alternative);
            var field = (TextBox)view.FindName("Folder");
            Check(field.IsReadOnly && field.Text == alternative, "Chemin du bon dossier affiché");
            foreach (string button in new[] { "Chrome", "Explore", "Copy", "Close" }) {
                Check(view.FindName(button) is Button, "Bouton " + button);
            }

            view.Measure(new Size(536, Double.PositiveInfinity));
            Size size = view.DesiredSize;
            view.Arrange(new Rect(size));
            view.UpdateLayout();
            var canvas = new RenderTargetBitmap((int)Math.Ceiling(size.Width),
                (int)Math.Ceiling(size.Height), 96, 96, PixelFormats.Pbgra32);
            canvas.Render(view);
            Check(size.Height > 250 && size.Height < 750, "Rendu WPF hors écran");
            return 0;
        } catch (Exception error) {
            Console.Error.WriteLine(error);
            return 1;
        }
    }
}
