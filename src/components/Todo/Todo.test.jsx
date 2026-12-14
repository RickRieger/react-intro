// Tests for the todo app, with Vitest and React Testing Library.
// axios is replaced by a fake server (an array in memory), so the tests
// check what the page shows and what it sends, without todo-backend.
import React from "react";
import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { render, screen, within, cleanup, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import axios from "axios";
import Todo from "./Todo";

vi.mock("axios");

const API = "http://localhost:3001/api/todos";
let todos;
let nextId;

// A fake todo-backend: the same routes and answers, kept in memory
function fakeServer() {
  axios.get.mockImplementation(async (url) => {
    if (url === `${API}/get-all-todos`) return { data: { payload: [...todos] } };
    if (url.startsWith(`${API}/get-todos-by-sort`)) {
      const sorted = [...todos].sort((a, b) => a.dateAdded.localeCompare(b.dateAdded));
      return { data: { payload: url.endsWith("desc") ? sorted.reverse() : sorted } };
    }
    if (url.startsWith(`${API}/get-todos-by-done`)) {
      const isDone = url.includes("isDone=true");
      return { data: { payload: todos.filter((todo) => todo.isDone === isDone) } };
    }
    throw new Error(`unexpected GET ${url}`);
  });
  axios.post.mockImplementation(async (url, body) => {
    const todo = { _id: `id${nextId}`, todo: body.todo, isDone: false, dateAdded: `2021-06-20T00:00:0${nextId}Z` };
    nextId += 1;
    todos.push(todo);
    return { data: { payload: todo } };
  });
  axios.put.mockImplementation(async (url, body) => {
    const todo = todos.find((item) => url.endsWith(`/${item._id}`));
    Object.assign(todo, body);
    return { data: { payload: { ...todo } } };
  });
  axios.delete.mockImplementation(async (url) => {
    const todo = todos.find((item) => url.endsWith(`/${item._id}`));
    todos = todos.filter((item) => item !== todo);
    return { data: { payload: todo } };
  });
}

beforeEach(() => {
  todos = [
    { _id: "id1", todo: "walk the dog", isDone: false, dateAdded: "2021-06-20T00:00:01Z" },
    { _id: "id2", todo: "buy food", isDone: false, dateAdded: "2021-06-20T00:00:02Z" },
  ];
  nextId = 3;
  fakeServer();
});

afterEach(() => {
  cleanup();
  vi.resetAllMocks();
});

// the text of each todo shown, in order
const shownTodos = () => screen.queryAllByRole("listitem").filter((li) => li.className === "todolist-div").map((li) => li.firstChild.textContent);
const row = (text) => screen.getByText(text).closest("li");

async function renderLoaded() {
  const user = userEvent.setup();
  render(<Todo />);
  await waitFor(() => expect(shownTodos()).toEqual(["walk the dog", "buy food"]));
  return user;
}

async function addTodo(user, text) {
  const input = screen.getByRole("textbox", { name: "New todo" });
  await user.clear(input);
  if (text) await user.type(input, text);
  await user.click(screen.getByRole("button", { name: "Submit" }));
}

describe("loading", () => {
  it("says it is loading, then shows the todos from the server", async () => {
    render(<Todo />);
    expect(screen.getByText(/Loading the todos/)).toBeTruthy();
    await waitFor(() => expect(shownTodos()).toEqual(["walk the dog", "buy food"]));
    expect(screen.queryByText(/Loading the todos/)).toBeNull();
  });

  it("shows a message when the server does not answer", async () => {
    axios.get.mockRejectedValue(new Error("Network Error"));
    render(<Todo />);
    expect(await screen.findByRole("alert")).toHaveProperty("textContent", "Couldn't load the todos: the server didn't answer. Please try again.");
  });
});

describe("adding", () => {
  it("adds a todo, trimmed, and clears the box", async () => {
    const user = await renderLoaded();
    await addTodo(user, "  feed the cat ");
    await waitFor(() => expect(shownTodos()).toEqual(["walk the dog", "buy food", "feed the cat"]));
    expect(axios.post).toHaveBeenCalledWith(`${API}/create-todo`, { todo: "feed the cat" });
    expect(screen.getByRole("textbox", { name: "New todo" }).value).toBe("");
  });

  it("refuses an empty todo, including only spaces", async () => {
    const user = await renderLoaded();
    for (const text of ["", "   "]) {
      await addTodo(user, text);
      expect(screen.getByRole("alert").textContent).toBe("Cannot create empty todo");
    }
    expect(axios.post).not.toHaveBeenCalled();
  });

  it("refuses a todo that is already there, whatever its case", async () => {
    const user = await renderLoaded();
    await addTodo(user, "Walk The Dog");
    expect(screen.getByRole("alert").textContent).toBe("Todo already exists");
    expect(axios.post).not.toHaveBeenCalled();
  });

  it("keeps both todos when two are added and the answers come back together", async () => {
    const user = await renderLoaded();
    // hold both answers, then send them at the same moment
    const answers = [];
    axios.post.mockImplementation(
      (url, body) =>
        new Promise((resolve) => {
          answers.push(() => resolve({ data: { payload: { _id: `id-${body.todo}`, todo: body.todo, isDone: false } } }));
        })
    );
    await addTodo(user, "first");
    await addTodo(user, "second");
    expect(answers.length).toBe(2);
    answers.forEach((answer) => answer());
    await waitFor(() => expect(shownTodos()).toEqual(["walk the dog", "buy food", "first", "second"]));
  });
});

describe("done, edit and delete", () => {
  it("marks a todo done, and Undo marks it not done again", async () => {
    const user = await renderLoaded();
    await user.click(within(row("walk the dog")).getByRole("button", { name: "Done" }));
    expect(axios.put).toHaveBeenLastCalledWith(`${API}/update-done-by-id/id1`, { isDone: true });
    await waitFor(() => expect(screen.getByText("walk the dog").className).toContain("li-style-isDone"));

    await user.click(within(row("walk the dog")).getByRole("button", { name: "Undo" }));
    expect(axios.put).toHaveBeenLastCalledWith(`${API}/update-done-by-id/id1`, { isDone: false });
    await waitFor(() => expect(screen.getByText("walk the dog").className).not.toContain("li-style-isDone"));
  });

  it("edits a todo, and does not save an empty edit", async () => {
    const user = await renderLoaded();
    await user.click(within(row("buy food")).getByRole("button", { name: "Edit" }));
    const edit = screen.getByRole("textbox", { name: "Edit todo" });
    await user.clear(edit);
    await user.type(edit, "   {Enter}");
    expect(axios.put).not.toHaveBeenCalled();
    expect(screen.getByRole("textbox", { name: "Edit todo" })).toBeTruthy();

    await user.clear(edit);
    await user.type(edit, " buy bread {Enter}");
    expect(axios.put).toHaveBeenCalledWith(`${API}/update-todo-by-id/id2`, { todo: "buy bread" });
    await waitFor(() => expect(shownTodos()).toEqual(["walk the dog", "buy bread"]));
  });

  it("deletes a todo", async () => {
    const user = await renderLoaded();
    await user.click(within(row("walk the dog")).getByRole("button", { name: "Delete" }));
    await waitFor(() => expect(shownTodos()).toEqual(["buy food"]));
  });
});

describe("sorting", () => {
  it("sorts by date, filters by done, and Show All brings back the whole list", async () => {
    const user = await renderLoaded();
    await user.click(screen.getByRole("button", { name: "Sort by Date - Newest to oldest" }));
    await waitFor(() => expect(shownTodos()).toEqual(["buy food", "walk the dog"]));

    await user.click(within(row("buy food")).getByRole("button", { name: "Done" }));
    await user.click(screen.getByRole("button", { name: "Sort by Done" }));
    await waitFor(() => expect(shownTodos()).toEqual(["buy food"]));
    await user.click(screen.getByRole("button", { name: "Sort by Not Done" }));
    await waitFor(() => expect(shownTodos()).toEqual(["walk the dog"]));

    await user.click(screen.getByRole("button", { name: "Show All" }));
    await waitFor(() => expect(shownTodos()).toEqual(["walk the dog", "buy food"]));
  });
});
