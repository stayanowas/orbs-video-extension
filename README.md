<div align="center">
  <img src="extension/icon-256.png" width="88" alt="Icône orbs video">
  <h1>Orbs Video Extension</h1>
  <p>Lecture vidéo en arrière-plan sur Discord Web · Google Chrome · v1.2.1</p>
  <p><a href="https://github.com/stayanowas/orbs-video-extension/releases/latest/download/OrbsVideo-Setup.exe"><strong>Télécharger l’assistant Windows (.exe)</strong></a> &nbsp; · &nbsp; <a href="#installation-depuis-les-sources">Installer depuis les sources</a></p>
</div>

L’extension agit sur une vidéo de quête que tu as lancée dans Chrome. Elle tente de maintenir la lecture quand tu changes d’onglet. Elle ne lance aucune quête et ne récupère aucune récompense à ta place.

> [!WARNING]
> Projet indépendant, sans affiliation avec Discord. [Discord prévoit une pause quand tu changes de fenêtre](https://support.discord.com/hc/en-us/articles/22225719947543-Discord-Quests-FAQ) et [interdit la simulation de l’accomplissement des quêtes](https://discord.com/safety/platform-manipulation-policy-explainer). L’utilisation de cet outil peut entraîner des sanctions. Aucun crédit de progression ni aucune récompense ne sont garantis.

## Installation sur Windows

L’assistant fonctionne sur Windows 10 et 11 avec .NET Framework 4.8. Il extrait les fichiers localement et affiche une fenêtre d’aide. Tu gardes la main sur l’ajout de l’extension dans Chrome.

1. Télécharge [OrbsVideo-Setup.exe](https://github.com/stayanowas/orbs-video-extension/releases/download/v1.2.1/OrbsVideo-Setup.exe). L’EXE est **non signé**. Vérifie sa provenance et son empreinte avant de l’exécuter.
2. Ouvre l’assistant, puis clique sur **Copier le chemin** et **Ouvrir Chrome**.
3. Sur `chrome://extensions/`, active le **Mode développeur**. Clique sur **Charger l’extension non empaquetée**.
4. Colle le chemin dans le champ **Dossier**, puis valide. Épingle **orbs video** depuis le menu Extensions de Chrome.

Conserve le dossier indiqué par l’assistant, généralement `%LOCALAPPDATA%\OrbsVideo`. Tu peux supprimer l’EXE une fois l’installation terminée.

<details>
<summary>Vérifier l’empreinte SHA-256 de la version 1.2.1</summary>

Dans PowerShell, depuis le dossier de téléchargement, exécute

```powershell
Get-FileHash .\OrbsVideo-Setup.exe -Algorithm SHA256
```

Valeur attendue pour le fichier publié

```text
5D90806062D64568AB268CF01018A090BD102AAF70EF8333591C80EB8E0CE343
```

La comparaison permet de détecter un fichier différent. Elle ne remplace pas une signature numérique.

</details>

## Installation depuis les sources

Télécharge les [sources de la version 1.2.1](https://github.com/stayanowas/orbs-video-extension/archive/refs/tags/v1.2.1.zip) ou clone le dépôt. Après extraction, ouvre `chrome://extensions/`, active le **Mode développeur** et sélectionne **Charger l’extension non empaquetée**. Choisis uniquement le sous-dossier [extension](extension/) qui contient `manifest.json`.

## Utilisation

Lance une seule vidéo sur la [page Quêtes](https://discord.com/quest-home), puis clique sur l’icône violette. Laisse l’onglet ouvert. Un deuxième clic désactive l’extension pour cette vidéo.

| Badge | Signification |
| --- | --- |
| **ON** | Le temps de lecture local avance. Seul Discord confirme la progression de la quête. |
| **II** | Le lecteur est en pause. Reprends la vidéo dans Discord. |
| **…** | L’extension attend que la vidéo avance. |
| **?** | Aucune vidéo unique détectée. Vérifie qu’une seule vidéo est visible. |
| **WEB** | Ouvre la page Quêtes dans Chrome. |
| **!** | Échec de l’activation. Recharge l’onglet avant de réessayer. |

Pour désinstaller, retire **orbs video** de `chrome://extensions/`, puis supprime le dossier de l’extension si tu n’en as plus besoin.

## Fonctionnement et confidentialité

- [manifest.json](extension/manifest.json) déclare les permissions `activeTab` et `scripting`. Le clic autorise le script à intervenir sur l’onglet actif. Le code vérifie le domaine et le chemin de la page.
- [extension.js](extension/extension.js) remplace temporairement la méthode `pause()` de la vidéo sélectionnée quand la page perd le focus ou devient invisible. La désactivation rétablit la méthode d’origine. Un changement du lecteur Discord peut modifier ce comportement.
- L’extension ne collecte aucun identifiant, n’ajoute aucune télémétrie et n’envoie aucune requête de progression. Discord Web conserve ses propres échanges réseau.

## Compiler et tester

L’extension fonctionne directement depuis ses [trois fichiers](extension/). Pour reconstruire l’assistant [C# et WPF](installer/) sous Windows x64, utilise PowerShell et le compilateur de .NET Framework 4.8. Depuis la racine du dépôt, lance

```powershell
.\build.ps1 -Test
```

Le script produit `dist\OrbsVideo-Setup.exe`. Il contrôle le contenu des ressources, la réutilisation des dossiers, la conservation des fichiers existants et le rendu de la fenêtre hors écran. Une recompilation peut donner une empreinte différente de celle du binaire publié.

Avec Node.js 20 ou plus récent, lance les tests simulés de l’extension sans connexion à Discord

```sh
node tests/extension.test.cjs
```

## Licence

Le code de l’extension, de l’assistant et des tests est sous [licence MIT](LICENSE). Les marques et visuels de tiers appartiennent à leurs titulaires respectifs.
