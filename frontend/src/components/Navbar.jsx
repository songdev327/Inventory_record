
import { Link } from "react-router-dom";
import "./index.css";

function Navbar() {


  return (
    <>
      <nav class="main-header navbar navbar-expand navbar-white navbar-light">

        <ul class="navbar-nav">
          <li class="nav-item">
            <a class="nav-link" data-widget="pushmenu" href=" " role="button">
              <i class="fas fa-bars"></i>
            </a>
          </li>
        </ul>

        <ul class="navbar-nav ml-auto">
        

          <li class="nav-item">
            <Link
              class="nav-link"
              data-widget="fullscreen"
              href="#"
              role="button"
            >
              <i class="fas fa-expand-arrows-alt text-dark"></i>
            </Link>
          </li>
        </ul>
      </nav>
    </>
  );
}

export default Navbar;