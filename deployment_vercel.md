# Déploiement sur Vercel

## Paramètres du projet

Dans Vercel, importer le dépôt Git puis utiliser les paramètres suivants :

| Paramètre           | Valeur            |
| ------------------- | ----------------- |
| Framework Preset    | `Other`           |
| Root Directory      | `./`              |
| Install Command     | `npm install`     |
| Build Command       | `npm run build`   |
| Output Directory    | Ne pas surcharger |
| Development Command | `npm run dev`     |
| Node.js Version     | `24.x`            |

Le build utilise Nitro avec le preset `vercel` configuré dans `vite.config.ts`. Il génère
directement la structure Vercel Build Output API dans `.vercel/output`, y compris la fonction SSR.
Il ne faut donc pas définir `dist`, `public` ou `.vercel/output/static` comme Output Directory.

## Variables d'environnement

Aucune variable personnalisée n'est requise pour le SEO. Dans les paramètres Vercel,
laisser activée l'exposition automatique des variables système. Le serveur autorise
l'indexation uniquement lorsque `VERCEL_ENV=production` et hors développement local.
En preview, en local ou si la variable est absente, il renvoie `X-Robots-Tag: noindex`.

Si des variables sont ajoutées plus tard, les renseigner dans :

`Project Settings > Environment Variables`

Les variables destinées au navigateur doivent commencer par `VITE_`.

## Premier déploiement

1. Pousser le projet sur GitHub, GitLab ou Bitbucket.
2. Dans Vercel, cliquer sur `Add New > Project`.
3. Importer le dépôt.
4. Reporter les paramètres du tableau ci-dessus.
5. Cliquer sur `Deploy`.

Chaque push sur la branche de production déclenchera ensuite un nouveau déploiement.

## Domaine personnalisé

Dans `Project Settings > Domains`, affecter le domaine officiel sans `www` à la
production, tel que défini par `siteOrigin` dans `src/lib/seo.ts`. Configurer une
redirection permanente (308 ou 301) directement vers ce domaine pour le sous-domaine
`.vercel.app` de production et, s'il est configuré, pour l'alias `www`. Vérifier que
la destination est atteinte en un saut, avec le chemin et les paramètres d'origine.
Appliquer les enregistrements DNS indiqués par Vercel chez le fournisseur du domaine.

Pour chaque nouvelle page indexable, déclarer `staticData: { seo: {} }` sur sa route
et ajouter ses URL publiques concrètes au sitemap. Pour une route dynamique, énumérer
les enregistrements publiés depuis leur source de données. Si des paramètres sont
nécessaires au contenu, les valider sur la route et les déclarer dans
`seo.canonicalSearchKeys`. Le sitemap doit reprendre ces variantes si elles sont
indexables. Le domaine canonique provient toujours de `siteOrigin`.

## Vérification avant déploiement

Depuis PowerShell :

```powershell
cd D:\0_dev\3_divers\adelepsy
npm.cmd install
npm.cmd run build
npm.cmd run test:seo
```

Après le déploiement, vérifier :

- `/`
- `/rendez-vous`
- `/sitemap.xml`
- `/robots.txt`
- la redirection des alias, par exemple avec `/rendez-vous?utm_source=test`
- le header `X-Robots-Tag: noindex` d'une preview et son absence sur le domaine officiel
- les liens téléphone et email
- le rendu sur mobile

Dans Google Search Console, soumettre `/sitemap.xml` dans la propriété officielle,
puis inspecter les deux pages publiques pour comparer les URL canoniques déclarées
avec celles sélectionnées par Google après recrawl.

## Déploiement avec la CLI

Optionnel :

```powershell
npx.cmd vercel
npx.cmd vercel --prod
```

Pour déployer un build déjà généré :

```powershell
npm.cmd run build
npx.cmd vercel deploy --prebuilt --prod
```

## Dépannage

- Si Vercel tente d'utiliser Bun, conserver explicitement `npm install` comme Install Command.
- Si le build réussit mais que les routes SSR renvoient une erreur, vérifier que l'Output
  Directory n'a pas été surchargé.
- Ne pas déployer uniquement le dossier `public` : l'application utilise TanStack Start et SSR.
- Les avertissements `use client` affichés pendant le build sont actuellement non bloquants.

## Documentation

- [Configurer un build Vercel](https://vercel.com/docs/builds/configure-a-build)
- [Vercel Build Output API](https://vercel.com/docs/build-output-api/v3)
- [Déploiement avec la CLI Vercel](https://vercel.com/docs/cli/deploying-from-cli)
