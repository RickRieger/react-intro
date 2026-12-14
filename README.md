# Dopest Todo App (React + Express + MongoDB)

[![Test and deploy](https://github.com/RickRieger/react-intro/actions/workflows/deploy.yml/badge.svg)](https://github.com/RickRieger/react-intro/actions/workflows/deploy.yml)

**Live: [rickrieger.github.io/react-intro](https://rickrieger.github.io/react-intro/)**

A todo app in **React**, written with class components, that saves to my **Express** and **MongoDB** API, [todo-backend](https://github.com/RickRieger/todo-backend). I built the two together at the **Code Immersives** bootcamp in New York City (**June 2021**). The repo is a fork of my instructor's starter, a todo list kept only in the page. My commits connected it to the server and added editing, sorting and the reusable `Button` component.

> **The first visit can take up to a minute.** The API runs on Render's free plan, which puts the server to sleep after 15 minutes without visits. The page says so while it waits.

## What it does

- add a todo (empty and duplicate todos are refused, whatever their case)
- mark it **Done**, which strikes it through, or **Undo** that
- **Edit** its text (Enter or Submit saves) and **Delete** it
- sort by date, newest or oldest first, or show only the done or the not-done todos; **Show All** brings back the whole list

Every change goes to the server, so the list is still there next time.

## How it's hosted

| Part | Where | Free plan |
| --- | --- | --- |
| this React app | **GitHub Pages**, built by GitHub Actions | static files only |
| the API, [todo-backend](https://github.com/RickRieger/todo-backend) | **Render** | sleeps after 15 idle minutes |
| the database | **MongoDB Atlas** | one small free cluster |

The browser loads the page from GitHub Pages, and the page calls the API on Render, which reads and writes the todos in Atlas.

## Run it on your computer

Start [todo-backend](https://github.com/RickRieger/todo-backend) first: it listens on port 3001 and needs MongoDB. Then:

```bash
npm ci
npm start        # http://localhost:3000, using the API at http://localhost:3001
npm run build    # the finished page, in dist/
```

To use another API, such as the hosted one, set `VITE_API_URL` when you start or build: `VITE_API_URL="https://..." npm start`. On GitHub, the deploy workflow takes it from the repository variable of the same name.

## How it works

| Component | Its job |
| --- | --- |
| [`App.jsx`](src/App.jsx) | the page: the header and the todo app |
| [`Todo.jsx`](src/components/Todo/Todo.jsx) | holds the list in `state`, talks to the API with **axios**, and renders the form, the sort buttons and the rows |
| [`TodoList.jsx`](src/components/Todo/TodoList.jsx) | one row: shows the todo, or an input while editing, and its Edit, Done and Delete buttons |
| [`Button.jsx`](src/components/common/Button.jsx) | a reusable button: the text and the click handler come in as **props** |

**State lives in one place.** `Todo` keeps the list. The rows don't change it themselves: `Todo` passes them functions as props (`handleDoneByID`, `handleEditByID`, `handleDeleteByID`). A row calls them, and `Todo` asks the server, then updates its state, and React redraws the list.

**Updating state from the previous state.** A server's answers can arrive together, so each update starts from the latest list:

```js
this.setState((prevState) => ({
  todoList: [...prevState.todoList, createdTodo.data.payload],
  todoInput: "",
}));
```

**Built with Vite.** `npm start` runs Vite's development server, and `npm run build` makes the files GitHub Pages serves. `import.meta.env.VITE_API_URL` is replaced by the API address at build time.

## Run the tests

```bash
npm test   # expected: 10 passing
```

[`Todo.test.jsx`](src/components/Todo/Todo.test.jsx) uses **Vitest** and **React Testing Library**. axios is replaced by a fake server in memory, and the tests click and type as a person would: loading, the server-down message, adding, Done and Undo, editing, deleting, sorting, and two adds whose answers arrive together. **GitHub Actions** runs them on every push and only publishes the page if they pass.

## Cleanup log

### 2026-12-14

My two commits, on June 10 and 20, 2021, connected my instructor's starter to my API and added editing, sorting and `Button`. It worked on my computer, with the API running alongside. This cleanup fixes a few bugs, moves the build to Vite, and puts the app online with the API hosted for free.

**1. Done couldn't be undone**

*Why:* the row called `handleDoneByID(_id)` without saying whether the todo was done, so the request always sent `isDone: !undefined`, which is `true`. A done todo stayed done. The row now sends its current state, and the button says **Undo** on a done todo.

```js
// before
<button id="done-button" onClick={() => handleDoneByID(_id)}>

// after
<button className="done-button" onClick={() => handleDoneByID(_id, isDone)}>
  {isDone ? "Undo" : "Done"}
</button>
```

**2. A todo could go missing from the list**

*Why:* each answer from the server built the new list from `this.state.todoList`. When two answers arrived together, both started from the same old list, so the second replaced the first. The todo was saved, but only showed up after a reload. The updates now use `setState` with a function of the previous state (see [How it works](#how-it-works)). They also make a new object for a changed todo instead of changing the one in state, which React expects.

**3. Blank todos, errors you couldn't see**

*Why:*

- the "Cannot create empty todo" check measured the text before trimming it, so a todo of only spaces got through; todos and edits are now trimmed, and an empty edit isn't saved
- a failed request only went to the browser console, so the page looked like nothing happened; it now shows a message under the form
- while the list loads, the page says the free server can take a minute to wake up

**4. Create React App to Vite**

*Why:* Create React App is no longer maintained, and `react-scripts` 4 doesn't build on current Node. `npm audit` reported 220 advisories (20 critical), nearly all in its tools. I moved the build to **Vite**, the usual replacement. The components are the same; the files with JSX are now `.jsx`, `index.html` moved to the project root, and `npm start` and `npm run build` work as before. React went from 17 to 18 (`createRoot` instead of the deprecated `ReactDOM.render`), and axios from 0.21 to 1. Now 0 advisories.

`package.json` also listed `proptypes`, a different package from the `prop-types` the code imports. It only worked because React's own packages installed `prop-types`, so it's fixed.

**5. Online**

*Why:* the API address was fixed as `http://localhost:3001`, so the app only worked next to a local server. It now comes from `VITE_API_URL`, the API is hosted on Render with the database on MongoDB Atlas, and GitHub Actions publishes this app on GitHub Pages (see [How it's hosted](#how-its-hosted)).

**6. Layout and HTML**

*Why:*

- on a phone, the 95px title, the 450px input and the 550px rows were wider than the screen; they now fit from 320px up
- every row repeated `id="edit-button"` (and the same for Done and Delete), but an id must be unique, so they're classes now
- each row was a `<div>` inside the `<ul>`, and is now an `<li>`
- the white text on the yellow Done button was hard to read, so it's dark now
- **Show All** brings back the whole list after a sort or filter; before, only a reload did

**7. Tidy, tests, README**

*Why:*

- I removed debugging `console.log`s, the client-side sort functions and buttons left commented out after the server took over sorting, and unused props and packages
- the 10 tests are new
- this README replaces Create React App's, which described commands for a setup the project no longer uses

The instructor's class examples in [`App-versions/`](App-versions) are unchanged. They aren't part of the app.
