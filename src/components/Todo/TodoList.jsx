import React, { Component } from "react";
import PropTypes from "prop-types";
import "./TodoList.css";
export class TodoList extends Component {
  state = {
    canEdit: false,
    editInput: this.props.item.todo,
  };
  onHandleEditClick = () => {
    this.setState((prevState) => {
      return {
        canEdit: !prevState.canEdit,
        // start each edit from the todo's current text
        editInput: this.props.item.todo,
      };
    });
  };
  handleEditOnChange = (event) => {
    this.setState({
      editInput: event.target.value,
    });
  };
  onHandleEditSubmit = (id) => {
    const editInput = this.state.editInput.trim();
    // an empty edit isn't saved: the input stays open
    if (editInput.length === 0) {
      return;
    }
    this.setState({ canEdit: false });
    if (editInput !== this.props.item.todo) {
      this.props.handleEditByID(id, editInput);
    }
  };
  render() {
    const { todo, _id, isDone } = this.props.item;
    const { handleDeleteByID, handleDoneByID } = this.props;
    const { canEdit, editInput } = this.state;
    return (
      <li className="todolist-div">
        {canEdit ? (
          <input
            type="text"
            value={editInput}
            onChange={this.handleEditOnChange}
            onKeyDown={(event) => event.key === "Enter" && this.onHandleEditSubmit(_id)}
            name="editInput"
            aria-label="Edit todo"
            autoFocus
          />
        ) : (
          <span className={`li-style ${isDone ? "li-style-isDone" : ""}`}>{todo}</span>
        )}
        <span className="todo-buttons">
          {canEdit ? (
            <button onClick={() => this.onHandleEditSubmit(_id)} className="edit-button">
              Submit
            </button>
          ) : (
            <button onClick={this.onHandleEditClick} className="edit-button">
              Edit
            </button>
          )}
          {/* send the current isDone, so Done can also be undone */}
          <button className="done-button" onClick={() => handleDoneByID(_id, isDone)}>
            {isDone ? "Undo" : "Done"}
          </button>
          <button onClick={() => handleDeleteByID(_id)} className="delete-button">
            Delete
          </button>
        </span>
      </li>
    );
  }
}
TodoList.propTypes = {
  item: PropTypes.object.isRequired,
  handleDeleteByID: PropTypes.func.isRequired,
  handleDoneByID: PropTypes.func.isRequired,
  handleEditByID: PropTypes.func.isRequired,
};
export default TodoList;
