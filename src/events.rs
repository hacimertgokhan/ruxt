//! Bounded, ephemeral JSON notifications for native handlers.
use axum::{
    http::{StatusCode, header},
    response::{
        IntoResponse, Response, Sse,
        sse::{Event, KeepAlive},
    },
};
use std::{convert::Infallible, sync::Arc, time::Duration};
use tokio::sync::{Semaphore, broadcast};

/// One hub per audience. Authenticate the request before calling subscribe.
#[derive(Clone)]
pub struct EventHub {
    sender: broadcast::Sender<Arc<str>>,
    slots: Arc<Semaphore>,
}

impl Default for EventHub {
    fn default() -> Self {
        Self {
            sender: broadcast::channel(64).0,
            slots: Arc::new(Semaphore::new(128)),
        }
    }
}

impl EventHub {
    /// Broadcast one JSON value. A zero count means nobody was listening.
    pub fn publish(&self, value: &impl serde::Serialize) -> anyhow::Result<usize> {
        let data = serde_json::to_string(value)?;
        anyhow::ensure!(data.len() <= 16384, "events must fit in 16 KiB");
        Ok(self.sender.send(data.into()).unwrap_or(0))
    }
    /// Subscribe to future events. Slow clients reconnect rather than accumulate a backlog.
    pub fn subscribe(&self) -> Response {
        let Ok(permit) = self.slots.clone().try_acquire_owned() else {
            return StatusCode::SERVICE_UNAVAILABLE.into_response();
        };
        let stream = futures_util::stream::unfold(
            (self.sender.subscribe(), permit),
            |(mut receiver, permit)| async move {
                let data = receiver.recv().await.ok()?;
                Some((
                    Ok::<_, Infallible>(Event::default().data(data.as_ref())),
                    (receiver, permit),
                ))
            },
        );
        (
            [
                (header::CACHE_CONTROL, "no-store, no-transform"),
                (header::HeaderName::from_static("x-accel-buffering"), "no"),
            ],
            Sse::new(stream).keep_alive(KeepAlive::default().interval(Duration::from_secs(15))),
        )
            .into_response()
    }
}
