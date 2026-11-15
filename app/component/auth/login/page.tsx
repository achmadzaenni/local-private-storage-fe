import React from 'react'
import Submit from '../../button/submit'

const page = () => {
  return (
    <div className="flex min-h-full flex-col justify-center px-6 py-12 lg:px-8">
      <div className="mt-10 sm:mx-auto sm:w-full sm:max-w-sm">
    <form action="login" method="post" className="space-y-6" >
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
        <Submit />
    </form>
      </div>
    </div>
  )
}

export default page