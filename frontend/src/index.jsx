import ReactDOM from 'react-dom/client';
import reportWebVitals from './reportWebVitals';


import {createBrowserRouter,RouterProvider,} from "react-router-dom";

import Home from './home/Home';

import Prslist from './inventoty/prslist';

import Okbarchart from './inventoty/Okbarchart';

import Nglist from './inventoty/nglist';

import NgBarChart from './inventoty/NgBarChart';

import NgstackBar from './inventoty/NgstackBar';

import OkBarVisual from './inventoty/OkBarVisual';

import TableData from './inventoty/TableData';

import Prslistandnglist from './inventoty/Prslistandnglist';

import Prslistpirm from './inventoty/prslistpirm';

import OkLineChart from './inventoty/OkLineChart';

import IntegratedList from './inventoty/IntegratedList';
import SearchDataGrove from './inventoty/SearchDataGrove';
import GroveModel from './setting/GroveModel';
import NgGrove from './setting/NgGrove';






const router = createBrowserRouter([

  {path: "/", element: <Home />},
  
  {path: "/nglist", element: <Nglist />},

  {path: "/NgBarChart", element: <NgBarChart />},

  {path: "/Prslistandnglist", element: <Prslistandnglist />},

  {path: "/NgstackBar", element: <NgstackBar />},

  {path: "/prslist", element: <Prslist />},

  {path: "/OkBarVisual", element: <OkBarVisual />},

  {path: "/Okbarchart", element: <Okbarchart />},


  {path: "/Prslistpirm", element: <Prslistpirm />},

  {path: "/OkLineChart", element: <OkLineChart />},

  {path: "/TableData", element: <TableData />},

  {path: "/IntegratedList", element: <IntegratedList />},
  
  {path: "/searchdata", element: <SearchDataGrove />},

  {path: "/groveModel", element: <GroveModel />},
  {path: "/ngGrove", element: <NgGrove />},



  ]);

const root = ReactDOM.createRoot(document.getElementById('root'));
root.render(
    <RouterProvider router={router} />
);

reportWebVitals();