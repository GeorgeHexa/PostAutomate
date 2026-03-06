<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class Post extends Model
{
    protected $fillable = [
        'title',
        'content',
        'image_path',
        'image_name',
        'drive_file_id',
        'drive_folder_id',
        'drive_folder_name',
        'platforms',
        'scheduled_at',
        'status',
    ];

    protected $casts = [
        'platforms' => 'array',
        'scheduled_at' => 'datetime',
    ];
}
