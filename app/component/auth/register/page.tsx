import React from 'react'
import Submit from '../../button/submit'
import { FaGoogle } from 'react-icons/fa'

const Register = () => {
  return (
    <div className="flex min-h-full flex-col justify-center px-6 py-12 lg:px-8">
      <div className="mt-10 sm:mx-auto sm:w-full sm:max-w-sm">
    <form action="register" method="post" className="space-y-6" >
      <div>
        <label htmlFor="usernm" className='text-sm/6 font-medium text-gray-100'>Nama</label>
        <div className="mt-2">
        <input type="text" id="usernm" className='w-full bg-white/5 border border-gray-400 rounded-lg p-1 outline-1 -outline-offset-1 outline-white/10 placeholder:text-gray-500 focus:outline-2 focus:-outline-offset-2 focus:outline-cyan-800/70 sm:text-sm/6' placeholder="Enter your name" />
        </div>
      </div>
      <div>
        <label htmlFor="pswd" className='text-sm/6 font-medium text-gray-100'>Password</label>
        <div className="mt-2">
        <input type="password" id="pswd" className='w-full bg-white/5 border border-gray-400 rounded-lg p-1 outline-1 -outline-offset-1 outline-white/10 placeholder:text-gray-500 focus:outline-2 focus:-outline-offset-2 focus:outline-cyan-800/70 sm:text-sm/6' placeholder="Enter your password" />
        </div>
      </div>
      <div>
        <label htmlFor="confirmpswd" className='text-sm/6 font-medium text-gray-100'>Confirm Password</label>
        <div className="mt-2">
        <input type="password" id="confirmpswd" className='w-full bg-white/5 border border-gray-400 rounded-lg p-1 outline-1 -outline-offset-1 outline-white/10 placeholder:text-gray-500 focus:outline-2 focus:-outline-offset-2 focus:outline-cyan-800/70 sm:text-sm/6' placeholder="Confirm your password" />
        </div>
      </div>
      <div>
        or continue with
        <div className="mt-2">
        <button type="button" className='flex space-x-1 px-3 py-1.5 rounded-xl shadow-md w-full'><FaGoogle/><div><span className='font-bold text-blue-500'>G</span><span className='font-bold text-red-500'>o</span><span className='font-bold text-yellow-500'>o</span><span className='font-bold text-blue-500'>g</span><span className='font-bold text-green-500'>l</span><span className='font-bold text-red-500'>e</span></div></button>
        </div>
      </div>
        <Submit />
    </form>
      </div>
    </div>
  )
}

export default Register