<!DOCTYPE html>
<html>
<head>
    <title>New Pending Blog Comment</title>
</head>
<body style="font-family: Arial, sans-serif; color: #333; line-height: 1.6;">
    <h2 style="color: #2563eb;">New Pending Blog Comment</h2>
    <p>A new guest comment has been posted and requires your approval.</p>
    
    <div style="background: #f8fafc; padding: 15px; border-radius: 8px; margin: 20px 0;">
        <p><strong>Post:</strong> {{ $comment->post->title }}</p>
        <p><strong>Name:</strong> {{ $comment->name }}</p>
        <p><strong>Email:</strong> {{ $comment->email }}</p>
        <p><strong>Comment:</strong><br/>
        {{ $comment->content }}</p>
    </div>

    <p>Please log in to the admin dashboard to approve or reject this comment.</p>
</body>
</html>
