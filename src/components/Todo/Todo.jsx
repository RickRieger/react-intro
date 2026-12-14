import React, { Component } from "react";
import Button from "../common/Button";
import axios from "axios";
import TodoList from "./TodoList";
import "./Todo.css";

// The todo-backend API. On your computer that's http://localhost:3001;
// the GitHub Pages build sets VITE_API_URL to the hosted copy on Render.
const API_URL = import.meta.env.VITE_API_URL || "http://localhost:3001";

export class Todo extends Component {
  state = {
    todoList: [],
    todoInput: "",
    error: null,
    errorMessage: "",
    loading: true,
  };

  componentDidMount() {
    this.getAllTodos();
  }

  // Shows a message under the form when a request to the server fails
  showServerError = (whatFailed) => {
    this.setState({
      loading: false,
      error: true,
      errorMessage: `Couldn't ${whatFailed}: the server didn't answer. Please try again.`,
    });
  };

  getAllTodos = async () => {
    try {
      //making a get request to the server
      let allTodos = await axios.get(`${API_URL}/api/todos/get-all-todos`);
      this.setState({
        todoList: allTodos.data.payload,
        loading: false,
        error: null,
        errorMessage: "",
      });
    } catch (e) {
      this.showServerError("load the todos");
    }
  };

  handleTodoOnChange = (event) => {
    this.setState({
      todoInput: event.target.value,
      error: null,
      errorMessage: "",
    });
  };

  handleOnSubmit = async (event) => {
    event.preventDefault();
    // spaces at the ends don't count, so "   " is empty
    const newTodo = this.state.todoInput.trim();
    if (newTodo.length === 0) {
      this.setState({
        error: true,
        errorMessage: "Cannot create empty todo",
      });
    } else {
      let checkIfTodoAlreadyExists = this.state.todoList.findIndex(
        (item) => item.todo.toLocaleLowerCase() === newTodo.toLocaleLowerCase()
      );
      if (checkIfTodoAlreadyExists > -1) {
        this.setState({
          error: true,
          errorMessage: "Todo already exists",
        });
      } else {
        try {
          let createdTodo = await axios.post(`${API_URL}/api/todos/create-todo`, {
            todo: newTodo,
          });
          // setState with a function gets the latest state, so two quick
          // adds can't overwrite each other
          this.setState((prevState) => ({
            todoList: [...prevState.todoList, createdTodo.data.payload],
            todoInput: "",
          }));
        } catch (e) {
          this.showServerError("add the todo");
        }
      }
    }
  };

  handleDeleteByID = async (_id) => {
    try {
      let deletedTodo = await axios.delete(`${API_URL}/api/todos/delete-todo-by-id/${_id}`);
      this.setState((prevState) => ({
        todoList: prevState.todoList.filter((item) => item._id !== deletedTodo.data.payload._id),
      }));
    } catch (e) {
      this.showServerError("delete the todo");
    }
  };

  // isDone is the todo's current state; the server gets the opposite
  handleDoneByID = async (id, isDone) => {
    try {
      let todoIsDoneUpdated = await axios.put(`${API_URL}/api/todos/update-done-by-id/${id}`, {
        isDone: !isDone,
      });
      // a new object for the changed todo, instead of changing the one in state
      this.setState((prevState) => ({
        todoList: prevState.todoList.map((item) =>
          item._id === todoIsDoneUpdated.data.payload._id
            ? { ...item, isDone: todoIsDoneUpdated.data.payload.isDone }
            : item
        ),
      }));
    } catch (e) {
      this.showServerError("update the todo");
    }
  };

  handleEditByID = async (id, editInput) => {
    try {
      let editedTodo = await axios.put(`${API_URL}/api/todos/update-todo-by-id/${id}`, {
        todo: editInput,
      });
      this.setState((prevState) => ({
        todoList: prevState.todoList.map((item) =>
          item._id === id ? { ...item, todo: editedTodo.data.payload.todo } : item
        ),
      }));
    } catch (e) {
      this.showServerError("save the edit");
    }
  };

  // the server sorts: "desc" = newest first, "asc" = oldest first
  sortByDate = async (sortOrder) => {
    try {
      let sortedTodo = await axios.get(`${API_URL}/api/todos/get-todos-by-sort?sort=${sortOrder}`);
      this.setState({
        todoList: sortedTodo.data.payload,
      });
    } catch (e) {
      this.showServerError("sort the todos");
    }
  };

  // shows only the done todos (true) or the others (false)
  sortByDone = async (isDone) => {
    try {
      let isDoneTodoArray = await axios.get(`${API_URL}/api/todos/get-todos-by-done?isDone=${isDone}`);
      this.setState({
        todoList: isDoneTodoArray.data.payload,
      });
    } catch (e) {
      this.showServerError("filter the todos");
    }
  };

  render() {
    return (
      <div>
        <div className="form-div">
          <form onSubmit={this.handleOnSubmit}>
            <input
              name="todoInput"
              type="text"
              onChange={this.handleTodoOnChange}
              value={this.state.todoInput}
              autoFocus
              id="inputTodo"
              aria-label="New todo"
              placeholder="What needs doing?"
            />
            <button type="submit">Submit</button>
            <br />
            <span className="error-message" role="alert">
              {this.state.error && this.state.errorMessage}
            </span>
          </form>
        </div>
        <div className="sorting">
          <ul>
            <li>
              <Button
                buttonName="Sort by Date - Newest to oldest"
                handleClickFunction={() => this.sortByDate("desc")}
              />
            </li>
            <li>
              <Button
                buttonName="Sort by Date - Oldest to newest"
                handleClickFunction={() => this.sortByDate("asc")}
              />
            </li>
            <li>
              <Button buttonName="Sort by Done" handleClickFunction={() => this.sortByDone(true)} />
            </li>
            <li>
              <Button buttonName="Sort by Not Done" handleClickFunction={() => this.sortByDone(false)} />
            </li>
            <li>
              <Button buttonName="Show All" handleClickFunction={this.getAllTodos} />
            </li>
          </ul>
        </div>
        {this.state.loading && (
          <p className="loading">
            Loading the todos… The free server sleeps when nobody has used it for a while, so the
            first visit can take up to a minute.
          </p>
        )}
        <div className="todo-div">
          <ul>
            {this.state.todoList.map((item) => {
              return (
                <TodoList
                  key={item._id}
                  item={item}
                  handleDeleteByID={this.handleDeleteByID}
                  handleDoneByID={this.handleDoneByID}
                  handleEditByID={this.handleEditByID}
                />
              );
            })}
          </ul>
        </div>
      </div>
    );
  }
}
export default Todo;
