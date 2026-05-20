<?php

use Illuminate\Support\Facades\Broadcast;

Broadcast::channel('App.Models.User.{id}', function ($user, $id) {
    return (int) $user->id === (int) $id;
});

Broadcast::channel('chat.{jobId}.{userMinId}.{userMaxId}', function ($user, $jobId, $userMinId, $userMaxId) {
    // Only the actual sender/receiver participants of this thread can join
    if ((int) $user->id === (int) $userMinId || (int) $user->id === (int) $userMaxId) {
        return [
            'id' => $user->id,
            'name' => $user->name,
            'role' => $user->role,
        ];
    }
    return false;
});
