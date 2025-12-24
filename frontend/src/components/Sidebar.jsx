import { Link } from 'react-router-dom';
import ReorderIcon from '@mui/icons-material/Reorder';

function Sidebar () {

    return (
      <>
        <aside className="main-sidebar sidebar-white elevation-4" id="sidebar-product">
          <a href=" " className="brand-link" id="pos-on">
            {/* <img src="dist/img/AdminLTELogo.png" alt="AdminLTE Logo" className="brand-image img-circle elevation-3" style={{opacity: '.8'}} /> */}
            <span className="text-primary text-center fw-bold">
              FRIST YIELD SYSTEM
            </span>
          </a>

          <div className="sidebar">
            <nav className="mt-2">
              <ul
                className="nav nav-pills nav-sidebar flex-column"
                data-widget="treeview"
                role="menu"
                data-accordion="false"
              >
                <li className="nav-item">
                  <Link to="/" className="nav-link">
                    <i className="text-white nav-icon fas fa-home" id="iconM" />
                    <p className="text-white fw-bold ml-1">HOME</p>
                  </Link>
                </li>
                <li className="nav-item mt-3">
                  <Link to="/prslist" className="nav-link">
                    <ReorderIcon className="text-white nav-icon" />
                    <p className="text-white fw-bold mr-3">PRS LIST</p>
                  </Link>
                </li>
                <li className="nav-item mt-3">
                  <Link to="/nglist" className="nav-link">
                    <ReorderIcon className="text-white nav-icon" />
                    <p className="text-white fw-bold mr-3">NG LIST</p>
                  </Link>
                </li>
                <li className="nav-item mt-3">
                  <Link to="/IntegratedList" className="nav-link">
                    <ReorderIcon className="text-white nav-icon" />
                    <p className="text-white fw-bold mr-3">PRO RECORD</p>
                  </Link>
                </li>
                <li className="nav-item mt-3">
                  <Link to="/searchdata" className="nav-link">
                    <ReorderIcon className="text-white nav-icon" />
                    <p className="text-white fw-bold mr-3">SEARCH DATA</p>
                  </Link>
                </li>

                <li className="nav-item mt-4">            
                    <p className="text-white fw-bold">SETTING</p>               
                </li>

                 <li className="nav-item">
                  <Link to="/groveModel" className="nav-link">
                    <ReorderIcon className="text-white nav-icon" />
                    <p className="text-white fw-bold mr-3">GROVE MODEL</p>
                  </Link>
                </li>
                 <li className="nav-item">
                  <Link to="/ngGrove" className="nav-link">
                    <ReorderIcon className="text-white nav-icon" />
                    <p className="text-white fw-bold mr-3">NG GROVE</p>
                  </Link>
                </li>
               
              </ul>
            </nav>
          </div>
        </aside>
      </>
    );
}

export default Sidebar;