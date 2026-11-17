
# Welcome to MindMeld app 👋

``` bash
my-app/
├── src/                      # 📦 All core app codebase resides here
│   ├── app/                  # 📂 EXCLUSIVELY FOR EXPO ROUTER (File-based navigation)
│   │   ├── (tabs)/           # 📂 Tab navigation folder group
│   │   │   ├── index.tsx     # Home tab screen (Route: /)
│   │   │   └── explore.tsx   # Explore tab screen (Route: /explore)
│   │   ├── +not-found.tsx    # Fallback screen for broken/unmatched routes
│   │   └── _layout.tsx       # Root layout file (Loads fonts, providers, global navigation)
│   │
│   ├── assets/               # 📂 Static assets (Fonts, local images, app splash icons)
│   ├── components/           # 📂 Reusable UI elements shared across screens (Buttons, Cards)
│   ├── constants/            # 📂 Style constants (Colors.ts, Theme configurations)
│   └── hooks/                # 📂 Reusable custom React hooks (e.g., useColorScheme)
│
├── AGENTS.md                 # 📄 Context parameters used natively by AI dev agents
├── app.json                  # ⚙️ Critical app configuration (App name, bundle IDs, app icons)
├── package.json              # 📦 Scripts (start, android, ios) and package dependencies
└── tsconfig.json             # 🛠️ TypeScript configurations and absolute path aliases (@/*)
``` 

## Get started

1. Start the app

   ```bash
   npx expo start
   ```
2. for independent w/ expo

   ```bash
   npx expo run:android --variant release
   ```

3. for independent w/o expo
	
   ```bash
   npx react-native run-android --mode=Release
   ```
4. Dev Mode
	
   ```bash
   npx expo start --dev-client
   ```

In the output, you'll find options to open the app in a

- [development build](https://docs.expo.dev/develop/development-builds/introduction/)
- [Android emulator](https://docs.expo.dev/workflow/android-studio-emulator/)
- [iOS simulator](https://docs.expo.dev/workflow/ios-simulator/)
- [Expo Go](https://expo.dev/go), a limited sandbox for trying out app development with Expo

You can start developing by editing the files inside the **app** directory. This project uses [file-based routing](https://docs.expo.dev/router/introduction).


### Other setup steps
- Learn more about the TypeScript setup in this template in our guide on ["Using TypeScript"](https://docs.expo.dev/guides/typescript/)

### Task needs to FINISH:
- App Icon ✅
- Home Page
- Progress Page
- Course Page
- Settings Page
- PDF Import
- MiniGame
- Security













### GIT RULE BOOK

[ALWAYS PUT TO GIT IGNORE ALL SENSITIVE DATA]

## REPO
```
git config --global init.defaultBranch main
```
- set  main branch

```
git remote add origin https://github.com/Taisho0/MindMeld.git
```
- connect local repo to the remote repo

## STAGING RESTORE
```
git restore --staged <file1> <file2>
```
-unstaged files

```
git restore --staged .
```
-unstaged all files

```
git restore <file1>
```
-undo changes on file

```
git restore <file1>
```
-undo changes on file

## COMMIT REDO & RESET

```
git commit --amend -m "Add contact form"
```
- redo commit only to change the comment [Do not use --amend on pushed commits]

```
git commit --amend --no-edit
```
- redo commit if added a file on staged without changing the commit [Do not use --amend on pushed commits]

```
git reset 5b9d3a7
```
- go back to previous commit [not pushed to repo]

```
git revert --no-edit 5b9d3a7
```
- go back to previous commit [pushed to repo]

```
git cat-file -p HEAD
```
- inspect the last commit

```
git restore --source=HEAD
```
- restore to the last commit if there are local changes
```
git reflog
```
- gets all commited including deleted

```
git reset --hard <reflog hash>
```
- move branch back to that commit

```
git branch [branch name] [reflog hash]
```
- create branch to save that recovered commit

## LOGS

```
git log --oneline
```
- check commit logs of every author

```
git show 5b9d3a7
```
-shows the exact changes on that commit

```
git log --oneline --graph --all
```
- visualize the branches


## PUSH

```
git push -u origin main
```
- origin is the name of repo main is the name of branch [-u makes the git to remember the link to simple {git push} next time]

## PULL

```
git pull --rebase origin main
```
- rebase your commits from local on top of the remote repo

## FETCH

```
git fetch --all
```
- download all references and objects from the remote repo without merging


## BRANCH

```
git branch -a
```
-shows all of the branches [* shows where you are]

```
git branch <branch name>
```
- creates branch like fix/menu-bar

```
git switch fix/menu-bar
```
- switch to other branch

```
git switch -c fix/menu-bar
```
- create branch and switch to it instantly

```
git branch -m <old-name> <new-name>
```
- rename the branch [just remove the old-name if you are renaming the branch you're on]

```
git branch -d fix/menu-bar
```
- delete branch after merging [use D to force delete if the branch has commits, you cannot delete the branch you're on]


## MERGING

```
git merge fix/menu-bar
```
- merge the created branch to main [must be on the main before merging the other branch]

```
git add index.html

git commit -m "Merge fix/menu-bar, keep the home"
```
- add first to tell git the conflict resolved, then merge [don't forget to check git status]

```
git merge --abort
```
- cancel the merging process [before the final commit]

```
git merge-base main fix/menu-bar
```
-checking the common ancestor of both branch

```
git merge --no-ff fix/menu-bar
```
- force merge even even fast-forward possible to stay shows on history

```
git diff --check
```
- check if there is conflict markers left


### EAS BUILD

```
npm install --global eas-cli
```
- Install expo application service

```
eas login
```
- log in to the account

```
eas build:configure
```
- run to create eas.json file

```
eas build --platform android --profile development
```
- create development build

```
eas build --platform android --profile preview
```
- create preview build


### GIT CERT
[https://www.gitquest.app/certifications/verify/?t=eyJpIjoiR1EtR0lULTIwMjYtQjhCNkJGNzEiLCJmIjoiSmVzc21hciIsImwiOiJNYXJjYWlkYSIsImMiOiJzZyIsImQiOiIyMDI2MTExMyIsInMiOiI1YTY2MDg1ZjA0MTA5N2VlIn0=]

[![Launch with Expo](https://github.com/expo/examples/blob/master/.gh-assets/launch.svg?raw=true)](https://launch.expo.dev/?github=<GH_REPO_URL>)