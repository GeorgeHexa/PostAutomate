<?php

namespace App\Http\Controllers;

use App\Models\Post;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Storage;

class PostController extends Controller
{
    public function index(Request $request)
    {
        $query = Post::orderBy('created_at', 'desc');

        if ($request->has('status')) {
            $query->where('status', $request->status);
        }

        return response()->json($query->get());
    }

    public function show($id)
    {
        $post = Post::find($id);
        if (!$post) return response()->json(['error' => 'Post not found'], 404);
        return response()->json($post);
    }

    public function store(Request $request)
    {
        $data = [
            'title' => $request->input('title'),
            'content' => $request->input('content'),
            'platforms' => $request->input('platforms', '[]'),
            'scheduled_at' => $request->input('scheduledAt'),
            'status' => $request->input('status', 'draft'),
            'drive_folder_id' => $request->input('driveFolderId'),
            'drive_folder_name' => $request->input('driveFolderName'),
        ];

        if ($request->hasFile('image')) {
            $file = $request->file('image');
            $path = $file->store('uploads', 'public');
            $data['image_path'] = $path;
            $data['image_name'] = $file->getClientOriginalName();
        }

        $post = Post::create($data);

        return response()->json(['id' => $post->id]);
    }

    public function update(Request $request, $id)
    {
        $post = Post::find($id);
        if (!$post) return response()->json(['error' => 'Post not found'], 404);

        $fields = ['title', 'content', 'platforms', 'status'];
        foreach ($fields as $field) {
            if ($request->has($field)) {
                $post->$field = $request->input($field);
            }
        }

        if ($request->has('scheduledAt')) {
            $post->scheduled_at = $request->input('scheduledAt');
        }
        if ($request->has('driveFolderId')) {
            $post->drive_folder_id = $request->input('driveFolderId');
        }
        if ($request->has('driveFolderName')) {
            $post->drive_folder_name = $request->input('driveFolderName');
        }

        if ($request->hasFile('image')) {
            // Delete old image if exists
            if ($post->image_path) {
                Storage::disk('public')->delete($post->image_path);
            }
            $file = $request->file('image');
            $post->image_path = $file->store('uploads', 'public');
            $post->image_name = $file->getClientOriginalName();
        }

        $post->save();

        return response()->json(['success' => true]);
    }

    public function destroy($id)
    {
        $post = Post::find($id);
        if ($post) {
            if ($post->image_path) {
                Storage::disk('public')->delete($post->image_path);
            }
            $post->delete();
        }
        return response()->json(['success' => true]);
    }

    public function image($id)
    {
        $post = Post::find($id);
        if (!$post || !$post->image_path) {
            return response('No image', 404);
        }
        return response()->file(Storage::disk('public')->path($post->image_path));
    }

    public function publish($id)
    {
        $post = Post::find($id);
        if (!$post) return response()->json(['error' => 'Post not found'], 404);

        // TODO: Implement actual social media publishing via APIs
        // For now, mark as published
        $post->status = 'published';
        $post->save();

        return response()->json(['success' => true, 'results' => []]);
    }
}
