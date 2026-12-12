# Welcome to MindMeld app 👋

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

## Thesis requirements

MindMeld keeps study data on-device and supports:

- Importing text and scanned PDFs for offline text extraction/OCR, followed by a review step where students can edit, add, or remove cards before saving.
- Manual deck and card creation, editing, and deletion.
- Flashcards with 0–5 confidence ratings and SM-2 review scheduling, plus multiple-choice, timed quiz, matching, and document-order activities.
- Randomized quiz question/answer order, due-card prioritization, and timed-session focus-loss tracking.
- Local study-session records, scores, duration, answer history, module mastery, recent error trends, and portable JSON backup/restore.
- SQLite persistence for decks, schedules, and study analytics.

### Platform and study-integrity limitations

- PDF text extraction and OCR quality depend on the source PDF, language, and device support. Scanned PDFs may take longer to process or may produce no usable text.
- Screenshot and screen-recording prevention is applied to study screens through the platform API where supported. Operating-system or external capture methods may still bypass it; MindMeld is not a high-stakes exam proctoring system.
- Focus-loss counts are informational and depend on the operating system reporting app-state changes.
- Build a development/production app to verify the complete native feature set; Expo Go may not include all project-native dependencies already used by the app.
- Backups are local files selected and shared by the student. The app does not sync data to an account, cloud service, or e-learning platform.

Run the app's checks before release:

```bash
npx expo lint
npx tsc --noEmit
```

### GIT RULE BOOK

[ALWAYS PUT TO GIT IGNORE ALL SENSITIVE DATA]

## REPO

```
git config --global init.defaultBranch main
```

- set main branch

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
