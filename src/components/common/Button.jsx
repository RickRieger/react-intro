import React from "react";

function Button(props) {
  return (
    <button type="button" onClick={() => props.handleClickFunction()}>
      {props.buttonName}
    </button>
  );
}

export default Button;
