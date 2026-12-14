import React from 'react'
import { Button } from '../ui/button'
import { Link, useLocation } from 'react-router-dom'
import { LogOut } from 'lucide-react'
import { useAuth } from '@/context/AuthContext'

const startsWith = (prefix) => (path) => path === prefix || path.startsWith(`${prefix}/`)

const HOME = { to: '/', label: 'Home', match: (path) => path === '/' }
const LINKS = {
    student: [
        HOME,
        { to: '/profile', label: 'Student Profile', match: startsWith('/profile') },
        { to: '/dashboard', label: 'Dashboard', match: (path) => startsWith('/dashboard')(path) || path.startsWith('/my-resume/') },
        { to: '/jobs', label: 'Job Matches', match: startsWith('/jobs') },
    ],
    admin: [
        HOME,
        { to: '/admin', label: 'Admin', match: startsWith('/admin') },
    ],
    guest: [
        HOME,
        { to: '/login', label: 'Sign in', match: startsWith('/login') },
        { to: '/register', label: 'Sign up', match: startsWith('/register') },
    ],
}

function Header() {
    const { pathname } = useLocation()
    const { user, loading, logout } = useAuth()
    const links = loading ? [HOME] : LINKS[user?.role] || LINKS.guest

    return (
        <div className='sticky top-0 z-40 border-b border-primary/10 bg-background/80 backdrop-blur'>
            <div className='mx-auto flex max-w-6xl items-center justify-between gap-4 px-5 py-3'>
                <Link to={'/'}>
                    <img src='/logo.svg' className='cursor-pointer' width={100} height={100} alt='AI Resume Builder' />
                </Link>
                <div className='flex flex-wrap items-center justify-end gap-2'>
                    {links.map((item) => {
                        const current = item.match(pathname)
                        return (
                            <Button key={item.to} asChild variant={current ? 'default' : 'outline'}>
                                <Link to={item.to} aria-current={current ? 'page' : undefined}>{item.label}</Link>
                            </Button>
                        )
                    })}
                    {user && (
                        <>
                            <span className='hidden px-2 text-sm text-gray-600 sm:inline' title={user.email}>
                                {user.name}{user.role === 'admin' ? ' (admin)' : ''}
                            </span>
                            <Button variant='ghost' onClick={logout} className='flex gap-2'>
                                <LogOut className='h-4 w-4' /> Log out
                            </Button>
                        </>
                    )}
                </div>
            </div>
        </div>
    )
}

export default Header
