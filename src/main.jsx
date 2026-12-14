import React from 'react'
import ReactDOM from 'react-dom/client'
import App from './App.jsx'
import './index.css'
import { RouterProvider, createBrowserRouter } from 'react-router-dom'
import Home from './home/index.jsx'
import Dashboard from './dashboard/index.jsx'
import EditResume from './dashboard/resume/[resumeId]/edit/index.jsx'
import ViewResume from './my-resume/[resumeId]/view/index.jsx'
import AdminDashboard from './admin/index.jsx'
import JobMatches from './jobs/index.jsx'
import StudentProfile from './profile/index.jsx'
import SignIn from './auth/SignIn.jsx'
import SignUp from './auth/SignUp.jsx'
import { AuthLayout } from './context/AuthContext.jsx'
import RequireAuth from './components/custom/RequireAuth.jsx'

const router=createBrowserRouter([
  {
    element:<AuthLayout/>,
    children:[
      {
        path:'/',
        element:<Home/>
      },
      {
        element:<App/>,
        children:[
          {
            path:'/login',
            element:<SignIn/>
          },
          {
            path:'/register',
            element:<SignUp/>
          },
          {
            element:<RequireAuth role='student'/>,
            children:[
              {
                path:'/dashboard',
                element:<Dashboard/>
              },
              {
                path:'/profile',
                element:<StudentProfile/>
              },
              {
                path:'/dashboard/resume/:resumeId/edit',
                element:<EditResume/>
              },
              {
                path:'/jobs',
                element:<JobMatches/>
              },
            ]
          },
          {
            element:<RequireAuth role='admin'/>,
            children:[
              {
                path:'/admin',
                element:<AdminDashboard/>
              },
            ]
          },
        ]
      },
      {
        // Public: share links open without signing in.
        path:'/my-resume/:resumeId/view',
        element:<ViewResume/>
      }
    ]
  }
])

ReactDOM.createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <RouterProvider router={router} />
  </React.StrictMode>,
)
