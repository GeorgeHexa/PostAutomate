<?php

use App\Http\Controllers\PostController;
use Illuminate\Support\Facades\Route;

Route::get('/posts', [PostController::class, 'index']);
Route::get('/posts/{id}', [PostController::class, 'show']);
Route::post('/posts', [PostController::class, 'store']);
Route::put('/posts/{id}', [PostController::class, 'update']);
Route::post('/posts/{id}', [PostController::class, 'update']); // FormData fallback
Route::delete('/posts/{id}', [PostController::class, 'destroy']);
Route::get('/posts/{id}/image', [PostController::class, 'image']);
Route::post('/posts/{id}/publish', [PostController::class, 'publish']);
